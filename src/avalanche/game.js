// THE GAME — Avalanche. Ski towards the camera, with the mountain coming down behind you.
// x runs right, z runs downhill towards the player, y is up from the snow. The run is a valley that winds;
// its floor is flat for the rules and only its banks rise. Everything that repeats is instanced.
// =============================================================================
const DARK = PALETTE.mode === 'dark', TAU = Math.PI * 2;
const { clamp, lerp, damp, smoothstep } = THREE.MathUtils;
const hex = color => new THREE.Color(color);
const mix = (a, b, t) => hex(a).lerp(hex(b), t);
// Looks must not use up the round's own random numbers.
let _fxSeed = 7;
const fxr = (a = 0, b = 1) => { _fxSeed = (_fxSeed * 16807) % 2147483647; return a + (b - a) * (_fxSeed / 2147483647); };
const hash = (a, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };

const WIDE = 21;                     // half the width of the valley floor
const GRAVITY = 23, HOP = 9.4, FLIP = 8.6;
const FAR_GAP = 44, LINK = 2.5;      // the furthest the snow falls behind, and the space between two penguins
const WHITE = hex('#ffffff'), BLACK = hex('#000000');
const C = {
  bg: hex(PALETTE.background), fg: hex(PALETTE.foreground), accent: hex(PALETTE.accent),
  snow: DARK ? hex(PALETTE.background).lerp(mix(PALETTE.blue, '#ffffff', 0.72), 0.72) : mix(PALETTE.background, '#ffffff', 0.7),
  powder: DARK ? mix(PALETTE.foreground, '#ffffff', 0.72) : hex('#ffffff'),
  shade: DARK ? mix(PALETTE.blue, PALETTE.background, 0.5) : mix(PALETTE.background, PALETTE.blue, 0.42),
  coal: DARK ? mix(PALETTE.background, '#000000', 0.45) : mix(PALETTE.foreground, '#000000', 0.35),
  bark: mix(PALETTE.orange, '#000000', 0.62),
  pine: DARK ? mix(PALETTE.green, PALETTE.background, 0.62) : mix(PALETTE.green, '#000000', 0.42),
  rock: DARK ? mix(PALETTE.muted, PALETTE.foreground, 0.12) : mix(PALETTE.foreground, '#ffffff', 0.35),
  wood: mix(PALETTE.orange, '#000000', 0.35),
};
const SCARVES = [PALETTE.red, PALETTE.yellow, PALETTE.green, PALETTE.cyan, PALETTE.magenta, PALETTE.orange].map(c => DARK ? hex(c) : hex(c).lerp(BLACK, 0.08));
const centre = z => 13 * Math.sin(z * 0.0071) + 7 * Math.sin(z * 0.0173 + 1.3) - 7 * Math.sin(1.3);
const bank = e => (e <= 0 ? 0 : e < 12 ? 0.05 * e * e : 7.2 + (e - 12) * 1.2);
const ground = (x, z) => bank(Math.abs(x - centre(z)) - WIDE);

// --- model kit ---------------------------------------------------------------
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1);
class Kit {
  constructor() { this.position = []; this.normal = []; this.color = []; this.mat = []; }
  // glow: own light. limb: how far it flaps. tint: 1 takes the colour given to each copy (scarves).
  add(geometry, color, { at = [0, 0, 0], rot = [0, 0, 0], scale = 1, glow = 0, limb = 0, tint = 0, mirror = false, paint = null } = {}) {
    const flat = geometry.index ? geometry.toNonIndexed() : geometry;
    const size = Array.isArray(scale) ? scale : [scale, scale, scale], shade = new THREE.Color();
    for (const side of mirror ? [1, -1] : [1]) {
      const m = new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3(...size));
      if (side < 0) m.premultiply(new THREE.Matrix4().makeScale(-1, 1, 1));
      const g = flat.clone().applyMatrix4(m), p = g.attributes.position, n = g.attributes.normal, flip = m.determinant() < 0;
      for (let i = 0; i < p.count; i += 3) for (const j of flip ? [0, 2, 1] : [0, 1, 2]) {
        const k = i + j;
        this.position.push(p.getX(k), p.getY(k), p.getZ(k));
        this.normal.push(n.getX(k), n.getY(k), n.getZ(k));
        const c = paint ? paint(shade.copy(color), p, n, k) : color;
        this.color.push(c.r, c.g, c.b);
        this.mat.push(glow, limb * side, tint);
      }
    }
    return this;
  }
  done() {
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
const cyl = (top, bottom, h, n = 10) => new THREE.CylinderGeometry(top, bottom, h, n);
const ball = (r, w = 16, h = 12) => new THREE.SphereGeometry(r, w, h);
const capsule = (r, l) => new THREE.CapsuleGeometry(r, l, 4, 10);
const lathe = (points, n = 18) => new THREE.LatheGeometry(points.map(p => new THREE.Vector2(...p)), n);
const ring = (r, t, n = 18, a = TAU) => new THREE.TorusGeometry(r, t, 6, n, a);

// --- models ------------------------------------------------------------------
const CAP = DARK ? C.snow.clone().lerp(C.powder, 0.5) : hex('#ffffff');
function pineModel(kind) {
  const kit = new Kit(), tiers = 4 + kind % 2, sides = 14;
  kit.add(cyl(0.26, 0.42, 1.6, 7), C.bark, { at: [0, 0.6, 0] });
  for (let i = 0; i < tiers; i++) {
    const k = i / (tiers - 1), r = lerp(2.15, 0.75, k), h = lerp(2.3, 1.8, k), y = 1.0 + i * 1.35;
    // Each tier is a skirt with ragged tips: bright snow lying on top, dark needles at the rim and under it.
    const g = new THREE.ConeGeometry(r, h, sides, 3, true), p = g.attributes.position;
    for (let j = 0; j < p.count; j++) {
      const a = Math.atan2(p.getZ(j), p.getX(j)), down = 0.5 - p.getY(j) / h, tip = Math.round(a / TAU * sides + 20) % 2;
      const reach = 1 + (tip ? 0.16 : -0.14) * down + 0.1 * Math.sin(a * 3 + i * 2 + kind) * down;
      p.setXYZ(j, p.getX(j) * reach, p.getY(j) - (tip ? 0.28 : 0) * down * down, p.getZ(j) * reach);
    }
    g.computeVertexNormals();
    kit.add(g, C.pine, { at: [0, y + h / 2, 0], rot: [0, i * 0.7 + kind, 0], paint: (c, q, n, v) => { const down = clamp((y + h - q.getY(v)) / h, 0, 1); return c.lerp(CAP, smoothstep(0.86 - down + 0.16 * Math.sin(q.getX(v) * 5 + kind), 0, 0.5) * 0.95); } });
    kit.add(new THREE.CircleGeometry(r * 0.92, sides).rotateX(Math.PI / 2), C.pine.clone().lerp(BLACK, 0.45), { at: [0, y + 0.1, 0] });
  }
  return kit.done();
}
function lumpy(radius, detail, squash, seed) {
  const g = new THREE.IcosahedronGeometry(radius, detail), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + 0.2 * Math.sin(x * 2.1 + seed) * Math.cos(z * 2.4 + seed * 2) + 0.12 * Math.sin(y * 4 + seed); p.setXYZ(i, x * k, y * k * squash, z * k); }
  g.computeVertexNormals();
  return g;
}
const snowOnTop = (from = 0.35) => (c, p, n, i) => c.lerp(CAP, smoothstep(n.getY(i), from, from + 0.3) * 0.95);
function rockModel(seed) {
  return new Kit().add(lumpy(1.5, 1, 0.75, seed), C.rock, { at: [0, 0.35, 0], paint: snowOnTop(0.45) })
    .add(lumpy(0.8, 1, 0.8, seed + 3), C.rock.clone().lerp(BLACK, 0.2), { at: [1.35, 0.15, 0.5], paint: snowOnTop(0.5) }).done();
}
function logModel() {
  const kit = new Kit().add(cyl(0.72, 0.8, 9, 14).rotateZ(Math.PI / 2), C.bark.clone().lerp(C.wood, 0.4), { at: [0, 0.6, 0], paint: snowOnTop(0.55) });
  for (const side of [-1, 1]) kit.add(new THREE.CircleGeometry(0.7, 14).rotateY(side * Math.PI / 2), hex(PALETTE.orange).lerp(WHITE, 0.25), { at: [side * 4.52, 0.6, 0] }).add(ring(0.4, 0.04, 14).rotateY(Math.PI / 2), C.wood, { at: [side * 4.53, 0.6, 0] });
  for (const [x, a] of [[-2.6, 0.5], [1.1, -0.4], [3, 0.7]]) kit.add(cyl(0.14, 0.22, 1.3, 7), C.bark, { at: [x, 1.2, 0.3], rot: [a, 0, a] });
  return kit.done();
}
const KICK = { wide: 8, long: 8, high: 2.5 };
function kickerModel() {
  // A wedge of packed snow with arrows that glow on its face.
  const s = new THREE.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(KICK.long * 0.62, 0.35, KICK.long, KICK.high); s.lineTo(KICK.long + 0.5, KICK.high); s.lineTo(KICK.long + 1.3, 0);
  const kit = new Kit().add(new THREE.ExtrudeGeometry(s, { depth: KICK.wide, bevelEnabled: false, curveSegments: 10 }).translate(0, 0, -KICK.wide / 2).rotateY(-Math.PI / 2), CAP);
  const lift = t => { const b = 2 * t * (1 - t), a = t * t; return [b * KICK.long * 0.62 + a * KICK.long, b * 0.35 + a * KICK.high]; };
  for (const at of [0.42, 0.62, 0.82]) for (const side of [-1, 1]) {
    const [z0, y0] = lift(at), [z1, y1] = lift(at + 0.11), w = 2.4, t = 0.07, g = new THREE.BufferGeometry();
    // Arrow arms: from the outside up to the middle.
    const P = [[side * w, y0 + t, z0], [side * w, lift(at + 0.06)[1] + t, lift(at + 0.06)[0]], [0, y1 + t, z1], [0, lift(at + 0.17)[1] + t, lift(at + 0.17)[0]]];
    const order = side > 0 ? [0, 2, 1, 1, 2, 3] : [0, 1, 2, 1, 3, 2];
    g.setAttribute('position', new THREE.Float32BufferAttribute(order.flatMap(i => P[i]), 3)); g.computeVertexNormals();
    const up = g.attributes.normal.getY(0) > 0 ? g : (() => { const r = new THREE.BufferGeometry(); r.setAttribute('position', new THREE.Float32BufferAttribute([0, 1, 2, 3, 4, 5].map(i => [0, 2, 1, 3, 5, 4][i]).flatMap(i => P[order[i]]), 3)); r.computeVertexNormals(); return r; })();
    kit.add(up, C.accent, { glow: 1 });
  }
  for (const side of [-1, 1]) { kit.add(cyl(0.07, 0.07, 2.6, 6), C.coal, { at: [side * (KICK.wide / 2 + 0.2), 1.3 + KICK.high * 0.6, KICK.long] }); kit.add(box(1.1, 0.7, 0.06, 0.02), hex(PALETTE.red), { at: [side * (KICK.wide / 2 + 0.75), 2.25 + KICK.high * 0.6, KICK.long], glow: 0.25 }); }
  return kit.done();
}
function penguinModel() {
  const body = DARK ? mix(PALETTE.background, '#000000', 0.5) : C.coal, belly = DARK ? C.powder : hex('#ffffff'), beak = hex(PALETTE.orange);
  return new Kit()
    .add(ball(0.72, 18, 14), body, { at: [0, 0.8, 0], scale: [0.95, 1.18, 0.9] })
    .add(ball(0.62, 16, 12), belly, { at: [0, 0.72, 0.17], scale: [0.9, 1.1, 0.88] })
    .add(ball(0.5, 16, 12), body, { at: [0, 1.75, 0.02] })
    .add(ball(0.3, 12, 10), belly, { at: [0.17, 1.72, 0.26], scale: [0.9, 1.1, 0.8], mirror: true })
    .add(ball(0.085, 8, 6), body, { at: [0.19, 1.83, 0.49], mirror: true })
    .add(new THREE.ConeGeometry(0.15, 0.36, 8).rotateX(Math.PI / 2), beak, { at: [0, 1.66, 0.62], scale: [1.3, 0.8, 1] })
    .add(ball(0.5, 10, 8), body, { at: [0.74, 0.95, 0], rot: [0, 0, 0.5], scale: [0.2, 1, 0.5], mirror: true, limb: 1 })
    .add(ball(0.26, 10, 6), beak, { at: [0.3, 0.06, 0.26], scale: [1, 0.35, 1.5], mirror: true })
    .add(ring(0.47, 0.15, 18).rotateX(Math.PI / 2), WHITE, { at: [0, 1.36, 0.02], tint: 1 })
    .add(box(0.22, 0.6, 0.12, 0.04), WHITE, { at: [0.28, 1.08, 0.5], rot: [-0.2, 0, 0.15], tint: 1 }).done();
}
function lodgeModel() {
  const wall = C.wood, lit = hex(PALETTE.yellow).lerp(WHITE, 0.2), kit = new Kit();
  for (let i = 0; i < 7; i++) kit.add(cyl(0.42, 0.42, 11, 8).rotateZ(Math.PI / 2), wall.clone().lerp(BLACK, i % 2 * 0.18), { at: [0, 0.4 + i * 0.74, 3.4] }).add(cyl(0.42, 0.42, 7.6, 8).rotateX(Math.PI / 2), wall.clone().lerp(BLACK, i % 2 * 0.18), { at: [5, 0.4 + i * 0.74, 0], mirror: true });
  const gable = new THREE.Shape([[-5.2, 0], [5.2, 0], [0, 4.2]].map(p => new THREE.Vector2(...p)));
  kit.add(new THREE.ExtrudeGeometry(gable, { depth: 0.4, bevelEnabled: false }), wall.clone().lerp(BLACK, 0.12), { at: [0, 5.2, 3.1] });
  for (const side of [-1, 1]) kit.add(box(8.2, 0.75, 9.4, 0.3), CAP, { at: [side * 3.0, 7.5, 0.5], rot: [0, 0, -side * 0.68] });
  kit.add(box(1.4, 3.4, 1.4, 0.1), C.rock, { at: [2.8, 9.6, -1.5] }).add(box(1.8, 0.4, 1.8, 0.15), CAP, { at: [2.8, 11.4, -1.5] });
  kit.add(box(2, 3.2, 0.3, 0.05), C.coal, { at: [0, 1.6, 3.85] }).add(box(1.6, 2.8, 0.3, 0.05), lit, { at: [0, 1.5, 3.95], glow: 0.9 });
  kit.add(box(1.9, 1.7, 0.3, 0.05), lit, { at: [3.1, 2.9, 3.85], glow: 1.1, mirror: true }).add(box(0.14, 1.8, 0.4, 0.02), C.coal, { at: [3.1, 2.9, 3.9], mirror: true }).add(box(2, 0.14, 0.4, 0.02), C.coal, { at: [3.1, 2.9, 3.9], mirror: true });
  kit.add(cyl(0.9, 0.9, 0.3, 18).rotateX(Math.PI / 2), lit, { at: [0, 6.6, 3.5], glow: 1.1 });
  return kit.done();
}
function archModel() {
  const kit = new Kit(), w = WIDE + 1.5;
  for (const side of [-1, 1]) kit.add(cyl(0.5, 0.65, 11, 10), C.wood, { at: [side * w, 5.5, 0] }).add(ball(0.75, 12, 8), hex(PALETTE.yellow).lerp(WHITE, 0.2), { at: [side * w, 11.6, 0], glow: 1.4 });
  for (let i = 0; i < 27; i++) {
    const t = i / 26, x = lerp(-w, w, t), y = 10.8 - 2.2 * (1 - (2 * t - 1) ** 2);
    kit.add(ball(0.34, 8, 6), SCARVES[i % 6].clone().lerp(WHITE, 0.15), { at: [x, y, 0], glow: 1.5 });
  }
  return kit.done();
}

// --- one material for all models ----------------------------------------------
const shared = { uTime: { value: 0 } };
function modelMaterial({ flat = false } = {}) {
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0, flatShading: flat });
  material.onBeforeCompile = shader => {
    shader.uniforms.uTime = shared.uTime;
    shader.uniforms.uRim = { value: mix(PALETTE.blue, '#ffffff', 0.5).multiplyScalar(DARK ? 0.34 : 0) };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 aMat; varying vec3 vMat; uniform float uTime;')
      .replace('#include <color_vertex>', '#include <color_vertex>\n#ifdef USE_INSTANCING_COLOR\n vColor.xyz = mix(color, color * instanceColor, aMat.z);\n#endif')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vMat = aMat;
        #ifdef USE_INSTANCING
          float flap = abs(aMat.y) * (0.5 + 0.5 * sin(uTime * 14.0 + instanceMatrix[3].z * 3.0));
          transformed.x += aMat.y * flap * 0.28; transformed.y += flap * 0.34;
        #endif`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vMat; uniform vec3 uRim;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance += vColor.rgb * vMat.x * ${DARK ? '1.25' : '0.4'} + uRim * pow(1.0 - saturate(dot(normalize(vViewPosition), normal)), 3.0);`);
  };
  material.customProgramCacheKey = () => `avalanche-${flat}`;
  return material;
}
class Pool {
  constructor(geometry, max, material, { tint = false, shadow = false } = {}) {
    this.mesh = new THREE.InstancedMesh(geometry, material, max);
    this.mesh.frustumCulled = false; this.mesh.castShadow = shadow;
    this.max = max; this.n = 0; this.tint = tint;
    if (tint) for (let i = 0; i < max; i++) this.mesh.setColorAt(i, WHITE);
    scene.add(this.mesh);
  }
  put(matrix, color = null) {
    if (this.n >= this.max) return;
    this.mesh.setMatrixAt(this.n, matrix);
    if (color) this.mesh.setColorAt(this.n, color);
    this.n++;
  }
  end() {
    this.mesh.count = this.n; this.mesh.visible = this.n > 0;
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.tint) this.mesh.instanceColor.needsUpdate = true;
    this.n = 0;
  }
}
const place = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => _m.compose(_v.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(sx, sy, sz));

// --- the snow, the sky and the wall of snow ----------------------------------------
const NOISE = `
  float h1(vec2 p){ vec3 q = fract(p.xyx * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + 1.0), f.x), f.y); }
  float h3(vec3 p){ p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
  float n3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y), mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + 1.0), f.x), f.y), f.z); }`;
const VALLEY = `float centre(float z){ return 13.0 * sin(z * 0.0071) + 7.0 * sin(z * 0.0173 + 1.3) - 7.0 * sin(1.3); }
  float bank(float e){ return e <= 0.0 ? 0.0 : e < 12.0 ? 0.05 * e * e : 7.2 + (e - 12.0) * 1.2; }`;
const world = { uFront: { value: -30 }, uMood: { value: hex(PALETTE.blue) }, uTime: shared.uTime };
let floor, sky, wall, wallBack, flakes;
function buildWorld() {
  const g = new THREE.PlaneGeometry(190, 260, 95, 130).rotateX(-Math.PI / 2);
  const material = new THREE.MeshStandardMaterial({ color: C.snow, roughness: 0.95 });
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, world, { uGlint: { value: DARK ? C.powder : hex(PALETTE.background) }, uDeep: { value: DARK ? C.bg.clone().lerp(BLACK, 0.3) : C.shade } });
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vAt;\n${VALLEY}`)
      .replace('#include <beginnormal_vertex>', `vec3 at0 = (modelMatrix * vec4(position, 1.0)).xyz; float mid = centre(at0.z), away = abs(at0.x - mid) - ${WIDE.toFixed(1)};
        float rise = away <= 0.0 ? 0.0 : away < 12.0 ? 0.1 * away : 1.2; vec3 objectNormal = normalize(vec3(-sign(at0.x - mid) * rise, 1.0, 0.0));`)
      .replace('#include <begin_vertex>', 'vec3 transformed = position; transformed.y += bank(away); vAt = vec3(at0.x, transformed.y, at0.z);');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vAt; uniform float uFront, uTime; uniform vec3 uGlint, uDeep, uMood;\n${NOISE}`)
      .replace('#include <normal_fragment_maps>', `
        // Wind ripples and soft humps, as a tilt of the surface only.
        vec2 p = vAt.xz; float e = 0.35;
        float a0 = n2(p * 0.16) * 2.2 + n2(p * vec2(0.5, 1.1)) * 0.55, ax = n2((p + vec2(e, 0)) * 0.16) * 2.2 + n2((p + vec2(e, 0)) * vec2(0.5, 1.1)) * 0.55, az = n2((p + vec2(0, e)) * 0.16) * 2.2 + n2((p + vec2(0, e)) * vec2(0.5, 1.1)) * 0.55;
        normal = normalize(normal + mat3(viewMatrix) * vec3(a0 - ax, 0.0, a0 - az) * ${DARK ? '1.15' : '0.7'});`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        vec2 cell = floor(vAt.xz * 5.0); float glint = step(0.9935, h1(cell)) * smoothstep(0.35, 0.0, length(fract(vAt.xz * 5.0) - 0.5)) * pow(0.5 + 0.5 * sin(h1(cell + 7.0) * 40.0 + uTime * 2.0 + vAt.z * 0.4), 6.0);
        totalEmissiveRadiance += uGlint * glint * ${DARK ? '1.6' : '0.0'} + uMood * ${DARK ? '0.06' : '0.0'};`)
      .replace('#include <opaque_fragment>', `
        // The wall throws its own shadow ahead of itself.
        float gloom = smoothstep(17.0, 0.0, vAt.z - uFront + n2(vAt.xz * 0.3) * 4.0);
        outgoingLight = mix(outgoingLight, uDeep, gloom * ${DARK ? '0.62' : '0.5'});
        #include <opaque_fragment>`);
  };
  floor = new THREE.Mesh(g, material);
  floor.receiveShadow = true; floor.frustumCulled = false;
  scene.add(floor);

  // Sky and far peaks: seen only from the low cameras, so it is drawn last and costs nothing in play.
  sky = new THREE.Mesh(new THREE.SphereGeometry(180, 40, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { uTop: { value: DARK ? C.bg.clone().lerp(BLACK, 0.35) : mix(PALETTE.background, PALETTE.blue, 0.45) }, uLow: { value: DARK ? mix(PALETTE.background, PALETTE.blue, 0.5) : mix(PALETTE.background, '#ffffff', 0.5) }, uMood: world.uMood, uPeak: { value: C.shade }, uCap: { value: C.powder }, uTime: shared.uTime },
    vertexShader: 'varying vec3 d; void main(){ d = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }',
    fragmentShader: `varying vec3 d; uniform vec3 uTop, uLow, uMood, uPeak, uCap; uniform float uTime; ${NOISE}
      float ridge(float a, float s){ float r = 0.0, k = 0.5; for (int i = 0; i < 6; i++) { r += k * (1.0 - abs(n2(vec2(a * s, float(i) * 9.0 + s)) * 2.0 - 1.0)); s *= 2.1; k *= 0.5; } return r; }
      void main(){
        vec3 v = normalize(d); float up = v.y, a = atan(v.x, -v.z);
        vec3 col = mix(uLow, uTop, smoothstep(0.0, 0.6, up)); col += uMood * ${DARK ? '0.28' : '0.06'} * exp(-up * 5.0);
        vec2 g = vec2(a * 70.0, up * 80.0), c = floor(g); float r = h1(c);
        col += ${DARK ? 'uCap * step(0.955, r) * smoothstep(0.22, 0.0, length(fract(g) - 0.5)) * (r - 0.94) * 22.0' : 'vec3(0.0)'};
        ${DARK ? `float w = a * 3.0 + 0.5 * sin(a * 5.0 + uTime * 0.15), band = exp(-pow((up - 0.42 - 0.07 * sin(w * 1.7 + uTime * 0.1)) * 8.0, 2.0)); col += uMood * band * (0.35 + 0.65 * n2(vec2(a * 34.0 + uTime * 0.3, up * 2.0))) * 0.75;` : ''}
        for (int i = 0; i < 2; i++) {
          float far = 1.0 - float(i), top = (0.1 + 0.07 * far) + (0.24 + 0.05 * far) * (ridge(a + float(i) * 3.0, 1.6 + float(i)) - 0.42), under = top - up;
          float face = n2(vec2(a * 26.0 + up * 20.0, up * 46.0)) * 0.6 + n2(vec2(a * 80.0 - up * 60.0, up * 120.0)) * 0.4;
          vec3 rock = mix(uPeak, uCap, smoothstep(0.42, 0.62, face + 0.15 * smoothstep(0.12, 0.0, under)) * 0.55);
          col = mix(col, mix(rock, uLow, 0.35 + 0.35 * far), smoothstep(0.0, 0.004, under));
        }
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }`,
  }));
  sky.renderOrder = 5; sky.frustumCulled = false;
  scene.add(sky);

  // The avalanche: hundreds of billows, each born at the toe, swelling and climbing as the front runs over it.
  const PUFFS = 520, puff = new THREE.IcosahedronGeometry(1, 4), born = new Float32Array(PUFFS * 4);
  const billow = new THREE.InstancedBufferGeometry();
  const smooth = new Map(), index = [], verts = [];
  for (let i = 0; i < puff.attributes.position.count; i++) { const p = [0, 1, 2].map(k => puff.attributes.position.array[i * 3 + k]), key = p.map(n => Math.round(n * 1e4)).join(); if (!smooth.has(key)) { smooth.set(key, smooth.size); verts.push(...p); } index.push(smooth.get(key)); }
  billow.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3)); billow.setIndex(index);
  for (let i = 0; i < PUFFS; i++) born.set([((i * 0.61803) % 1 * 2 - 1) * 72, (i * 0.7548776) % 1, fxr(0.75, 1.3), fxr()], i * 4);
  billow.setAttribute('aBorn', new THREE.InstancedBufferAttribute(born, 4)); billow.instanceCount = PUFFS;
  const wallUniforms = { uTime: { value: 0 }, uLit: { value: DARK ? C.powder.clone().lerp(mix(PALETTE.yellow, PALETTE.orange, 0.4), 0.16) : C.powder.clone() }, uShade: { value: C.shade }, uDeep: { value: DARK ? C.bg.clone().lerp(hex(PALETTE.blue), 0.16) : mix(PALETTE.background, PALETTE.blue, 0.62) }, uMood: world.uMood, uSun: { value: new THREE.Vector3(-0.5, 0.78, 0.36).normalize() }, uBig: { value: 1 } };
  wall = new THREE.Mesh(billow, new THREE.ShaderMaterial({
    uniforms: wallUniforms,
    vertexShader: `attribute vec4 aBorn; uniform float uTime, uBig; varying vec3 vN, vP; varying float vY, vSeed, vLife; ${NOISE}
      void main(){
        float life = fract(aBorn.y + uTime * (0.15 + 0.1 * aBorn.w)), s = aBorn.w;
        float crest = (12.0 + 9.0 * n2(vec2(aBorn.x * 0.07, uTime * 0.25)) + 5.0 * s) * uBig, nose = 4.0 * (n2(vec2(aBorn.x * 0.13 + 9.0, uTime * 0.5)) - 0.5);
        float size = aBorn.z * mix(1.5, 5.6, smoothstep(0.0, 0.6, life)) * smoothstep(0.0, 0.05, life) * smoothstep(1.0, 0.9, life) * mix(1.0, uBig, 0.5);
        vec3 mid = vec3(aBorn.x + sin(uTime * 0.7 + s * 20.0) * 1.2, crest * (1.0 - pow(1.0 - life, 1.7)), mix(-1.2, -17.0, pow(life, 1.15)) + nose);
        vec3 n = position; float lump = n3(n * 1.9 + s * 37.0 + vec3(0.0, -uTime * 0.5, uTime * 0.7)), fine = n3(n * 4.3 + s * 11.0 - uTime * 0.6);
        vec3 p = mid + n * size * (0.78 + 0.42 * lump + 0.16 * fine);
        vN = n; vP = n * 1.9 + s * 37.0 + vec3(0.0, -uTime * 0.5, uTime * 0.7); vY = p.y / 20.0; vSeed = s; vLife = life;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: `uniform vec3 uLit, uShade, uDeep, uMood, uSun; varying vec3 vN, vP; varying float vY, vSeed, vLife; ${NOISE}
      void main(){
        float a = n3(vP), b = n3(vP * 2.6), e = 0.12; vec3 bump = vec3(n3(vP + vec3(e, 0, 0)), n3(vP + vec3(0, e, 0)), n3(vP + vec3(0, 0, e))) - a;
        vec3 n = normalize(normalize(vN) - bump * 3.4); float sun = dot(n, uSun) * 0.5 + 0.5;
        float light = smoothstep(0.28, 0.9, sun) * (0.62 + 0.38 * smoothstep(0.1, 0.75, a * 0.7 + b * 0.3));
        light = clamp(light + 0.1 * smoothstep(0.35, 1.0, vY) + 0.35 * smoothstep(0.16, 0.0, vLife), 0.0, 1.0);
        vec3 col = mix(uDeep, uShade, smoothstep(0.0, 0.34, light)); col = mix(col, uLit, smoothstep(0.26, 0.92, light));
        col += uMood * ${DARK ? '0.10' : '0.0'} * (1.0 - light);
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }`,
  }));
  wall.frustumCulled = false;
  scene.add(wall);
  wallBack = new THREE.Mesh(new THREE.PlaneGeometry(190, 16).translate(0, 4, 0), new THREE.MeshBasicMaterial({ color: DARK ? C.shade.clone().lerp(C.powder, 0.12) : wallUniforms.uDeep.value, fog: false }));
  wallBack.rotation.x = -0.75;
  scene.add(wallBack);

  // Snow in the air.
  const at = new Float32Array(650 * 3);
  for (let i = 0; i < 650; i++) at.set([fxr(0, 90), fxr(0, 34), fxr(0, 90)], i * 3);
  flakes = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(at, 3)), new THREE.ShaderMaterial({
    uniforms: { uTime: shared.uTime, uScale: { value: 1 }, uEye: { value: new THREE.Vector3() }, uColor: { value: DARK ? C.powder : C.shade.clone().lerp(WHITE, 0.3) } }, transparent: true, depthWrite: false,
    vertexShader: `uniform float uTime, uScale; uniform vec3 uEye; varying float vA; void main(){ vec3 p = position; p.y -= uTime * (3.0 + fract(p.x) * 2.0); p.x += sin(uTime + p.z) * 1.5; p.z += uTime * 4.0;
      vec3 size = vec3(90.0, 34.0, 90.0), low = uEye - vec3(45.0, 0.0, 60.0); low.y = 0.0; p = mod(p - low, size) + low; vec4 v = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * v; gl_PointSize = clamp((0.1 + 0.12 * fract(p.x * 0.0 + position.z * 3.1)) * uScale / -v.z, 1.5, 14.0); vA = (0.35 + 0.5 * fract(position.x * 3.3)) * smoothstep(3.0, 9.0, -v.z); }`,
    fragmentShader: `uniform vec3 uColor; varying float vA; void main(){ gl_FragColor = vec4(uColor, vA * smoothstep(1.0, 0.2, length(gl_PointCoord - 0.5) * 2.0));\n#include <colorspace_fragment>\n}`,
  }));
  flakes.frustumCulled = false; flakes.renderOrder = 8;
  scene.add(flakes);
}

// --- powder, splinters and tracks ------------------------------------------------
const SPARKS = 2600, CHUNKS = 160, TRACK = 420;
let sparks, sparkAt = 0, sparkDirty = false, fxTime = 0, chunks = [], tracks;
function buildEffects() {
  const g = new THREE.BufferGeometry();
  for (const name of ['position', 'aVel', 'aCol', 'aLife']) g.setAttribute(name, new THREE.BufferAttribute(new Float32Array(SPARKS * 3).fill(name === 'aLife' ? -99 : 0), 3).setUsage(THREE.DynamicDrawUsage));
  sparks = new THREE.Points(g, new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uScale: { value: 1 } }, transparent: true, depthWrite: false,
    vertexShader: `attribute vec3 aVel, aCol, aLife; uniform float uTime, uScale; varying vec3 vCol; varying float vA;
      void main(){ float t = uTime - aLife.x, k = t / aLife.y; vA = (t < 0.0 || k > 1.0) ? 0.0 : 1.0 - k; vCol = aCol;
        vec3 p = position + aVel * (1.0 - exp(-2.2 * t)) / 2.2; p.y = max(0.05, p.y - 4.0 * t * t); vec4 v = modelViewMatrix * vec4(p, 1.0);
        gl_Position = vA > 0.0 ? projectionMatrix * v : vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = aLife.z * uScale * (0.5 + 1.1 * k) / -v.z; }`,
    fragmentShader: `varying vec3 vCol; varying float vA;
      void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(vCol, smoothstep(1.0, 0.15, d) * min(1.0, vA * 1.5) * 0.8);\n#include <colorspace_fragment>\n}`,
  }));
  sparks.frustumCulled = false; sparks.renderOrder = 7;
  scene.add(sparks);

  // Two ski lines pressed into the snow, kept as one long ribbon each.
  tracks = { n: 0, at: 0, last: -1e9, mesh: null, p: new Float32Array(TRACK * 8 * 3) };
  const index = []; for (let i = 0; i < TRACK; i++) for (const s of [0, 4]) index.push(i * 8 + s, i * 8 + s + 1, i * 8 + s + 2, i * 8 + s + 1, i * 8 + s + 3, i * 8 + s + 2);
  const tg = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(tracks.p, 3).setUsage(THREE.DynamicDrawUsage)); tg.setIndex(index);
  tracks.mesh = new THREE.Mesh(tg, new THREE.MeshBasicMaterial({ color: DARK ? C.snow.clone().lerp(C.bg, 0.62) : C.snow.clone().lerp(C.shade, 0.75), side: THREE.DoubleSide, transparent: true, opacity: 0.75, depthWrite: false }));
  tracks.mesh.frustumCulled = false; tracks.mesh.renderOrder = 1;
  scene.add(tracks.mesh);
}
function spark(x, y, z, vx, vy, vz, color, life, size) {
  const a = sparks.geometry.attributes, i = sparkAt = (sparkAt + 1) % SPARKS;
  a.position.setXYZ(i, x, y, z); a.aVel.setXYZ(i, vx, vy, vz); a.aCol.setXYZ(i, color.r, color.g, color.b); a.aLife.setXYZ(i, fxTime, life, size);
  sparkDirty = true;
}
function burst(x, y, z, color, n, power, { size = 1, life = 0.8, vz = 0 } = {}) {
  for (let i = 0; i < n; i++) { const a = fxr(0, TAU), v = power * fxr(0.2, 1); spark(x, y, z, Math.cos(a) * v, fxr(0.1, 1) * power, Math.sin(a) * v + vz, color, life * fxr(0.5, 1.3), size * fxr(0.4, 1)); }
}
function splinter(x, y, z, color, n, power) {
  for (let i = 0; i < n; i++) { if (chunks.length >= CHUNKS) chunks.shift(); const a = fxr(0, TAU), v = power * fxr(0.3, 1), s = fxr(0.12, 0.4); chunks.push({ x, y, z, vx: Math.cos(a) * v, vy: fxr(0.3, 1) * power, vz: Math.sin(a) * v + 5, rx: fxr(0, 6), wx: fxr(-9, 9), ry: fxr(0, 6), s, sy: s * fxr(0.3, 1.8), life: fxr(0.8, 1.7), color }); }
}
function pressTrack(x, z, head, lifted) {
  if (z - tracks.last < 0.55) return;
  const i = tracks.at, j = (i + TRACK - 1) % TRACK, c = Math.cos(head), s = Math.sin(head), p = tracks.p;
  const edge = k => { const side = k < 2 ? -0.42 : 0.42, w = k % 2 ? 0.15 : -0.15; return [x + c * (side + w), 0.04, z - s * (side + w)]; };
  for (let k = 0; k < 4; k++) {
    const now = edge(k), base = (k < 2 ? 0 : 4) + (k % 2);
    if (tracks.prev && !lifted && !tracks.lifted && z - tracks.last < 4) p.set(tracks.prev[k], (i * 8 + base) * 3); else p.set(now, (i * 8 + base) * 3);
    p.set(now, (i * 8 + base + 2) * 3);
    (tracks.next ??= [])[k] = now;
  }
  tracks.prev = tracks.next; tracks.next = []; tracks.last = z; tracks.lifted = lifted; tracks.at = (i + 1) % TRACK;
  tracks.mesh.geometry.attributes.position.needsUpdate = true;
}

// --- the skier -------------------------------------------------------------------
let rig, scarf;
function buildSkier(material) {
  const suit = DARK ? hex(PALETTE.accent).lerp(WHITE, 0.08) : hex(PALETTE.accent), dark = C.coal, hot = DARK ? hex(PALETTE.yellow) : hex(PALETTE.yellow).lerp(BLACK, 0.05), glass = hex(PALETTE.orange), pale = mix(PALETTE.orange, '#ffffff', 0.7);
  const mesh = (kit, parent, at = [0, 0, 0]) => { const m = new THREE.Mesh(kit.done(), material); m.castShadow = true; m.position.set(...at); parent.add(m); return m; };
  const root = new THREE.Group(), flip = new THREE.Group(), hips = new THREE.Group();
  scene.add(root); root.add(flip); flip.add(hips);
  flip.position.y = 1.5; hips.position.y = -1.5;
  rig = { root, flip, hips };
  rig.body = mesh(new Kit()
    .add(capsule(0.62, 0.55), suit, { at: [0, 0.75, 0], scale: [1.08, 1, 0.86] })
    .add(box(1.34, 0.2, 1.1, 0.08), hot, { at: [0, 0.62, 0] })
    .add(box(0.95, 1.05, 0.5, 0.16), dark, { at: [0, 0.95, -0.62] }).add(box(0.7, 0.35, 0.16, 0.06), hot, { at: [0, 0.8, -0.9] }), hips, [0, 1.25, 0]);
  rig.head = mesh(new Kit()
    .add(ball(0.6, 20, 16), hot, { at: [0, 0.5, 0], scale: [1, 1, 1.05] })
    .add(ball(0.46, 14, 10), pale, { at: [0, 0.32, 0.2] })
    .add(box(0.98, 0.42, 0.4, 0.14), dark, { at: [0, 0.52, 0.4] }).add(box(0.84, 0.29, 0.2, 0.09), glass, { at: [0, 0.52, 0.55], glow: 0.8 })
    .add(ball(0.2, 10, 8), WHITE, { at: [0, 1.16, -0.05] }), rig.body, [0, 1.45, 0.02]);
  rig.legs = []; rig.arms = [];
  for (const side of [-1, 1]) {
    const leg = new THREE.Group(); leg.position.set(side * 0.42, 1.35, 0); hips.add(leg);
    mesh(new Kit().add(capsule(0.29, 0.6), dark, { at: [0, -0.5, 0.06], rot: [0.12, 0, 0] }).add(box(0.46, 0.5, 0.7, 0.12), hot, { at: [0, -1.02, 0.08] })
      .add(box(0.36, 0.09, 4.1, 0.04), suit, { at: [0, -1.29, 0.15] }).add(box(0.36, 0.09, 0.75, 0.04), suit, { at: [0, -1.13, 2.4], rot: [-0.5, 0, 0] }).add(box(0.2, 0.1, 1.2, 0.02), hot, { at: [0, -1.26, 1.3] }), leg);
    rig.legs.push(leg);
    const arm = new THREE.Group(); arm.position.set(side * 0.64, 1.1, 0.05); rig.body.add(arm);
    mesh(new Kit().add(capsule(0.22, 0.62), suit, { at: [side * 0.12, -0.4, 0.12], rot: [-0.3, 0, side * 0.22] }).add(ball(0.28, 10, 8), dark, { at: [side * 0.22, -0.88, 0.3] })
      .add(cyl(0.045, 0.045, 2.3, 6), hot, { at: [side * 0.3, -1.2, -0.45], rot: [0.95, 0, 0] }).add(cyl(0.2, 0.2, 0.05, 10), dark, { at: [side * 0.3, -1.68, -1.14], rot: [0.95, 0, 0] }), arm);
    rig.arms.push(arm);
  }
  // A scarf that streams out behind.
  const N = 13, g = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 6), 3)), index = [];
  for (let i = 0; i < N - 1; i++) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  g.setIndex(index);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: hex(PALETTE.red), side: THREE.DoubleSide, fog: false }));
  m.frustumCulled = false; scene.add(m);
  scarf = { N, m, points: Array.from({ length: N }, () => new THREE.Vector3()), neck: new THREE.Vector3(), fresh: true };
}
function drawScarf(dt) {
  const k = scarf, pos = k.m.geometry.attributes.position;
  rig.head.getWorldPosition(k.neck); k.neck.z -= 0.35;
  if (k.fresh) { k.points.forEach((p, i) => p.set(k.neck.x, k.neck.y, k.neck.z - i * 0.36)); k.fresh = false; }
  k.points[0].copy(k.neck);
  for (let i = 1; i < k.N; i++) {
    const p = k.points[i], q = k.points[i - 1], wave = Math.sin(shared.uTime.value * 13 - i * 0.75) * 0.028 * i;
    p.y -= dt * 2.6; p.x += wave * dt * 22; p.y += Math.cos(shared.uTime.value * 11 - i * 0.6) * 0.016 * i * dt * 22;
    _v.subVectors(p, q); const l = _v.length() || 1; p.copy(q).addScaledVector(_v, 0.36 / l);
    if (p.y < 0.3) p.y = 0.3;
  }
  k.points.forEach((p, i) => { const w = 0.27 + 0.1 * (i / k.N); pos.setXYZ(i * 2, p.x - w * 0.35, p.y + w, p.z); pos.setXYZ(i * 2 + 1, p.x + w * 0.35, p.y - w * 0.55, p.z); });
  pos.needsUpdate = true;
}

// @sound.js
let snd = null;
const play = (name, ...args) => { if (snd && !_muted) snd[name](...args); };
const side = x => clamp((x - S.x) / 16, -1, 1);                    // where on the screen a sound comes from
let drawnAt = 0;
setInterval(() => { if (snd && performance.now() - drawnAt > 250) snd.sleep(); }, 100);
function drawSound() {
  drawnAt = performance.now();
  if (!snd && _audio?.state === 'running') snd = makeSound(_audio);
  snd?.tick({ on: !_muted && !document.hidden && state !== 'paused' && state !== 'help', state, near: clamp(1 - gap() / FAR_GAP, 0, 1), v: S.v, inAir: S.mode === 'air' && S.h > 1.6, edge: S.head, chain: chain.length, stage });
}

// --- round state ---------------------------------------------------------------
let pools, S, wallZ = -30, things = [], balls = [], chain = [], path = [], strays = [], rowsTo = 0, lane = 0, stage = 1, gateZ = 0, lastGate = 0;
let saved_ = 0, fxWait = 0, ballWait = 0, banner = 0, overAt = 0, drift = 0, roar = 0, moodTo = hex(PALETTE.blue), told = {};
const MOODS = [PALETTE.blue, PALETTE.magenta, PALETTE.cyan, PALETTE.orange, PALETTE.green, PALETTE.red].map(hex);
const gap = () => S.z - wallZ;
const stageLength = n => 620 + 70 * Math.min(n, 6);
const hard = () => clamp((stage - 1) / 6 + (S.z - lastGate) / stageLength(stage) / 7, 0, 1);

function build() {
  renderer.shadowMap.type = THREE.PCFShadowMap;
  // Last light of the day: a low, golden sun, with everything it misses left to a blue sky.
  sun.intensity = DARK ? 4.1 : 2.0;
  sun.color = DARK ? mix(PALETTE.yellow, PALETTE.orange, 0.35).lerp(WHITE, 0.3) : hex('#ffffff');
  if (DARK) scene.traverse(o => { if (o.isHemisphereLight) { o.color = mix(PALETTE.blue, '#ffffff', 0.25); o.groundColor = mix(PALETTE.magenta, PALETTE.background, 0.55); o.intensity = 0.95; } });
  sun.shadow.mapSize.set(1536, 1536); sun.shadow.bias = -0.0012; sun.shadow.normalBias = 0.05;
  Object.assign(sun.shadow.camera, { left: -62, right: 62, top: 50, bottom: -50, near: 1, far: 160 });
  scene.add(sun.target);
  const fill = new THREE.DirectionalLight(DARK ? mix(PALETTE.blue, '#ffffff', 0.5) : '#ffffff', DARK ? 0.5 : 0.55); fill.position.set(0.3, 0.7, 1); scene.add(fill);
  scene.fog.color.copy(DARK ? mix(PALETTE.background, PALETTE.blue, 0.32) : C.snow); scene.fog.near = 75; scene.fog.far = 165;
  buildWorld(); buildEffects();
  const soft = modelMaterial(), crisp = modelMaterial({ flat: true });
  pools = {
    pine0: new Pool(pineModel(0), 200, soft, { shadow: true }), pine1: new Pool(pineModel(1), 200, soft, { shadow: true }), pine2: new Pool(pineModel(2), 200, soft, { shadow: true }),
    rock0: new Pool(rockModel(1), 60, crisp, { shadow: true }), rock1: new Pool(rockModel(5), 60, crisp, { shadow: true }),
    log: new Pool(logModel(), 24, soft, { shadow: true }), kick: new Pool(kickerModel(), 10, soft, { shadow: true }),
    penguin: new Pool(penguinModel(), 90, soft, { shadow: true, tint: true }),
    lodge: new Pool(lodgeModel(), 2, soft, { shadow: true }), arch: new Pool(archModel(), 2, soft, { shadow: true }),
    ball: new Pool(lumpy(1, 3, 1, 2), 12, new THREE.MeshStandardMaterial({ color: CAP, roughness: 0.9, flatShading: true }), { shadow: true }),
    chunk: new Pool(new THREE.DodecahedronGeometry(1, 0), CHUNKS, new THREE.MeshStandardMaterial({ roughness: 0.8, flatShading: true }), { tint: true }),
    crack: new Pool(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), 6, crackMaterial()),
  };
  pools.crack.mesh.renderOrder = 1;
  buildSkier(soft);
  buildComposer();
}
function crackMaterial() {
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uDeep: { value: DARK ? C.bg.clone().lerp(BLACK, 0.6) : mix(PALETTE.blue, '#000000', 0.45) }, uIce: { value: DARK ? mix(PALETTE.cyan, '#ffffff', 0.2) : mix(PALETTE.cyan, '#ffffff', 0.45) } },
    vertexShader: 'varying vec2 vUv; varying vec3 vAt; void main(){ vUv = uv; vec4 p = modelMatrix * instanceMatrix * vec4(position, 1.0); p.y += 0.06; vAt = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }',
    fragmentShader: `varying vec2 vUv; varying vec3 vAt; uniform vec3 uDeep, uIce; ${NOISE}
      void main(){ float j = (n2(vec2(vAt.x * 0.55, 3.0)) - 0.5) * 0.16 + (n2(vec2(vAt.x * 2.1, 8.0)) - 0.5) * 0.07, k = (n2(vec2(vAt.x * 0.55, 13.0)) - 0.5) * 0.16 + (n2(vec2(vAt.x * 2.1, 18.0)) - 0.5) * 0.07;
        float top = 0.93 + j - vUv.y, low = vUv.y - 0.07 - k, ends = min(vUv.x, 1.0 - vUv.x) * 12.0; float inside = min(min(top, low), ends * 0.1); if (inside < 0.0) discard;
        // The far wall of the crack is the one the camera sees: ice that darkens with depth.
        float wall = smoothstep(0.5, 0.0, low) ; vec3 col = mix(uDeep, uIce, smoothstep(0.62, 0.0, top) * 0.0 + wall * wall * 0.0 + smoothstep(0.55, 0.0, 1.0 - vUv.y - 0.07 + j) * (0.55 + 0.45 * n2(vec2(vAt.x * 1.6, vUv.y * 5.0))) * 0.75);
        gl_FragColor = vec4(col, smoothstep(0.0, 0.012, inside));
        #include <colorspace_fragment>
      }` });
}

// --- drawing at the size this computer can keep up with ------------------------------
let composer = null, bloom = null, quality = Math.min(1, saved.get('quality', 0.9) * 1.08), _slowFrames = { n: 0, sum: 0, last: 0, skip: 90 };
function buildComposer() {
  renderer.toneMapping = THREE.NeutralToneMapping;
  if (!DARK) return;
  composer = new THREE.EffectComposer(renderer, new THREE.WebGLRenderTarget(innerWidth, innerHeight, { type: THREE.HalfFloatType }));
  composer.addPass(new THREE.RenderPass(scene, camera));
  bloom = new THREE.UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.34, 0.5, 0.92);
  const full = bloom.setSize; bloom.setSize = function (w, h) { full.call(this, w / 1.6, h / 1.6); };
  composer.addPass(bloom);
  composer.addPass(new THREE.OutputPass());
  composer.addPass(smoothEdges());
}
// Smooths jagged edges in the finished picture (the FXAA idea: blur along an edge, never across it).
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
function resized() {
  const ratio = Math.min(devicePixelRatio, 2) * quality;
  renderer.setPixelRatio(ratio);
  composer?.setPixelRatio(ratio);
  composer?.setSize(innerWidth, innerHeight);
  // A narrow window needs a wider eye, so the valley still fits.
  camera.fov = clamp(2 * Math.atan(Math.tan(25 * Math.PI / 180) * Math.max(1, 1.45 / camera.aspect)) * 180 / Math.PI, 50, 92);
  camera.updateProjectionMatrix();
  sparks.material.uniforms.uScale.value = flakes.material.uniforms.uScale.value = innerHeight * ratio / (2 * Math.tan(camera.fov * Math.PI / 360));
}

function reset() {
  things = []; hintAt = []; lastRow = ''; balls = []; chain = []; strays = []; path = []; chunks = []; stage = 1; lastGate = 0; gateZ = stageLength(1); lane = 0; rowsTo = 62;
  saved_ = fxWait = overAt = drift = roar = banner = 0; ballWait = 9; told = {}; score = 0; wallZ = -42; world.uMood.value.copy(MOODS[0]); moodTo = MOODS[0];
  S = { x: centre(0), z: 0, h: 0, vy: 0, v: 17, head: 0, boost: 0, mode: 'ski', rot: 0, spin: 0, held: 0, t: 0, safe: 0, flips: 0, bestFlips: 0, crashes: 0, air: 0, land: 0, lean: 0, hopWait: 0, hopAsked: 0 };
  tracks.prev = null; tracks.last = -1e9; tracks.p.fill(0); scarf.fresh = true; forest.clear(); forestTo = -90;
  eye.fresh = true;
  $('banner').classList.remove('show');
}
function say(text, small = '', seconds = 1.6, minor = false) { $('banner').classList.toggle('minor', minor); $('banner').innerHTML = ''; const a = document.createElement('b'), b = document.createElement('span'); a.textContent = text; b.textContent = small; $('banner').append(a, b); $('banner').classList.add('show'); banner = seconds; }
function hint(key, text) { if (told[key]) return; told[key] = true; say('', buttonWords(text), 3); }

// --- the mountain, made row by row ahead of the skier ---------------------------------
const forest = new Map(); let forestTo = -90;
function growForest(to) {
  // Trees on the banks: looks only, the same for every run.
  for (; forestTo < to; forestTo += 3.4) for (const side of [-1, 1]) for (let k = 0; k < 3; k++) {
    const r = hash(forestTo, side * 7 + k), e = 3.5 + k * 8 + r * 8, z = forestTo + hash(forestTo, k + 20) * 3, x = centre(z) + side * (WIDE + e);
    if (hash(forestTo, k + 40 + side) < 0.22 || Math.abs(z - gateZ) < 15 && k < 2) continue;
    forest.set(`${forestTo}${side}${k}`, { kind: Math.floor(r * 99) % 3, x, z, y: ground(x, z) - 0.3, s: 0.85 + hash(z, k) * 0.75, turn: r * 6, fall: 0 });
  }
}
const inValley = (x, z, edge = 2.5) => clamp(x, centre(z) - WIDE + edge, centre(z) + WIDE - edge);
const tree = (x, z, s = 0.95 + random() * 0.35) => things.push({ type: 'tree', kind: Math.floor(random() * 3), x: inValley(x, z, 1), z, s, r: 0.95, high: 6, turn: random() * 6, fall: 0 });
const rock = (x, z) => things.push({ type: 'rock', kind: Math.floor(random() * 2), x: inValley(x, z), z, s: 0.9 + random() * 0.4, r: 1.5, high: 1.25, turn: random() * 6 });
const log = (x, z) => things.push({ type: 'log', x, z, s: 1, r: 1, half: 4.5, high: 1.25, turn: (random() - 0.5) * 0.16 });
const kicker = (x, z) => things.push({ type: 'kick', x: inValley(x, z, 5), z, s: 1 });
const penguin = (x, z, h = 0) => things.push({ type: 'penguin', x: inValley(x, z, 2), z, h, color: SCARVES[Math.floor(random() * 6)], turn: random() * 6 });
const ROWS = {
  scatter(z, d) { const n = 3 + Math.round(d * 4); for (let i = 0; i < n; i++) tree(centre(z) + ((i + random() * 0.8) / n * 2 - 1) * WIDE, z + random() * 22); penguin(centre(z) + (random() * 2 - 1) * 12, z + 11); return 36; },
  gate(z, d) {
    const open = lerp(15, 9.5, d); lane = clamp(lane + (random() * 2 - 1) * 17, -13, 13);
    for (let x = -WIDE + 1; x < WIDE; x += 4.1) if (Math.abs(x - lane) > open / 2) tree(centre(z) + x + random(), z + (random() - 0.5) * 2.5);
    for (let i = 0; i < 2; i++) penguin(centre(z) + lane, z + 1 + i * 4);
    return lerp(38, 34, d);
  },
  rocks(z, d) { const n = 4 + Math.round(d * 4); for (let i = 0; i < n; i++) rock(centre(z) + ((i + random()) / n * 2 - 1) * (WIDE - 2), z + random() * 18); if (random() < 0.5) penguin(centre(z) + (random() * 2 - 1) * 10, z + 8); return 32; },
  logs(z, d) {
    const skip = d < 0.6 ? Math.floor(random() * 5) : -1;
    for (let i = 0; i < 5; i++) if (i !== skip) log(centre(z) + (i - 2) * 8.9, z + (random() - 0.5) * 1.5);
    for (let i = 0; i < 3; i++) penguin(centre(z) + (random() * 2 - 1) * 14, z + 9 + i * 3);
    hintAt.push({ z: z - 34, key: 'hop', text: 'Tap SPACE to hop over logs and rocks' });
    return 36;
  },
  kick(z, d) {
    const x = (random() * 2 - 1) * 11, at = centre(z) + x; kicker(at, z);
    if (d > 0.25) kicker(centre(z) + (x > 0 ? x - 15 : x + 15), z + 4);
    for (let i = 0; i < 4; i++) rock(at + (i - 1.5) * 2.6, z + KICK.long + 6 + random() * 4);
    for (let i = 0; i < 3; i++) penguin(at + (random() - 0.5) * 3, z + 48 + i * 4);
    hintAt.push({ z: z - 30, key: 'flip', text: 'Off a ramp, hold SPACE to flip. Let go to land on your feet' });
    return 66;
  },
  slalom(z, d) { const n = 4 + Math.round(d * 2), side = random() < 0.5 ? -1 : 1; for (let i = 0; i < n; i++) { const s = (i % 2 ? 1 : -1) * side, at = z + i * lerp(15, 13, d); tree(centre(at) + s * 2.5, at); tree(centre(at) + s * 6.5, at + 1); tree(centre(at) + s * 10.5, at); tree(centre(at) + s * 15, at + 1); penguin(centre(at) - s * 5, at); } return n * 14 + 16; },
  crack(z, d) {
    things.push({ type: 'crack', x: centre(z), z, deep: lerp(6.5, 9, d) }); if (random() < 0.75) kicker(centre(z) + (random() * 2 - 1) * 12, z - KICK.long - 1.5);
    for (let i = 0; i < 2; i++) penguin(centre(z) + (random() * 2 - 1) * 12, z + 26 + i * 5);
    hintAt.push({ z: z - 36, key: 'crack', text: 'A crevasse. Jump it!' });
    return 52;
  },
};
let hintAt = [], lastRow = '';
function growRows() {
  while (rowsTo < S.z + 150) {
    // Keep the snow around a hut clear. Once the rows are past this hut, they are laid towards the next one.
    if (rowsTo > gateZ - 46 && rowsTo < gateZ + 34) { rowsTo = gateZ + 34; if (rowsTo > S.z + 150) break; }
    const goal = rowsTo < gateZ ? gateZ : gateZ + stageLength(stage + 1);
    if (rowsTo > goal - 46) break;
    const d = hard(), choice = [['scatter', 2], ['gate', stage > 1 ? 2.4 : 1], ['rocks', 1.6], ['logs', 1.5], ['kick', 2.2], ['slalom', stage > 1 ? 1.5 : 0.5], ['crack', stage > 1 ? 1.5 : 0]].filter(([name]) => name !== lastRow);
    let roll = random() * choice.reduce((a, [, w]) => a + w, 0), name = 'scatter';
    for (const [k, w] of choice) if ((roll -= w) <= 0) { name = k; break; }
    if (rowsTo < 70) name = 'scatter'; else if (!told.rowKick) { name = 'kick'; told.rowKick = true; } else if (!told.rowLog) { name = 'logs'; told.rowLog = true; }
    if (rowsTo + { slalom: 80, kick: 66, crack: 52 }[name] > goal - 20) name = 'rocks';
    lastRow = name;
    rowsTo += ROWS[name](rowsTo, d);
  }
}

// --- rules ---------------------------------------------------------------------
function crash(why, x = S.x) {
  if (S.safe > 0 || S.mode === 'tumble') return;
  S.mode = 'tumble'; S.t = 1.05; S.v = 5; S.boost = 0; S.vy = Math.max(S.vy, 5); S.crashes++; S.why = why; S.rot = S.spin = 0; S.tumble = 0; S.side = Math.sign(S.x - x) || 1;
  shake = 0.6; burst(S.x, 0.8, S.z, C.powder, 60, 9, { size: 1.5, life: 1 });
  play('crash', /tree|log/.test(why));
  // Half the penguins are thrown ahead, where they can be caught again.
  const lost = chain.splice(Math.floor(chain.length / 2));
  lost.forEach((p, i) => strays.push({ x: S.x, z: S.z, h: 1, vx: (random() * 2 - 1) * 10, vz: 13 + random() * 8, vy: 7 + random() * 4, color: p.color, wait: 0.7, turn: random() * 6 }));
  say('', lost.length ? 'Catch them!' : S.why, 1.1);
}
function takeoff(vy) { S.mode = 'air'; S.vy = vy; S.rot = S.spin = 0; S.held = 0; S.air = 0; }
function landed() {
  const flips = Math.round(Math.abs(S.rot) / TAU), off = Math.abs(Math.abs(S.rot) - flips * TAU);
  S.h = 0; S.vy = 0; S.mode = 'ski'; S.land = 1; S.rot = S.spin = 0;
  if (off > 1.15) { S.safe = 0; return crash('Feet first next time'); }
  burst(S.x, 0.2, S.z, C.powder, S.air > 0.9 ? 36 : 12, S.air > 0.9 ? 8 : 4, { size: 1.1, vz: 6 }); play('land', S.air);
  if (flips) {
    const points = 250 * flips * flips * (1 + chain.length); score += points; S.flips += flips; S.bestFlips = Math.max(S.bestFlips, flips); S.boost = Math.min(17, S.boost + 6 + 4 * flips); shake = 0.15;
    say(['', 'BACKFLIP', 'DOUBLE', 'TRIPLE', 'QUADRUPLE'][Math.min(flips, 4)], '+' + points.toLocaleString(), 1.3, true);
    play('trick', flips);
  }
}
function join(color, x) {
  chain.push({ color, x, born: 0, hop: 1 });
  score += 50; play('caught', chain.length, side(x));
  burst(x, 1, S.z, color, 10, 5, { size: 0.5, life: 0.5 });
  hint('chain', 'Each penguin multiplies your points. The snow takes the last ones first');
}
function where(i) {   // a penguin follows the line that was skied, jumps included
  const z = S.z - 3.2 - i * LINK; let hi = path.length - 1; if (hi < 1) return { x: S.x, h: 0, z };
  hi = clamp(Math.round((z - path[0].z) / 0.3), 1, hi);
  while (hi < path.length - 1 && path[hi].z < z) hi++; while (hi > 1 && path[hi - 1].z > z) hi--;
  const a = path[hi - 1], b = path[hi], t = clamp((z - a.z) / Math.max(1e-4, b.z - a.z), 0, 1);
  return { x: lerp(a.x, b.x, t), h: lerp(a.h, b.h, t), z };
}
function reachGate() {
  const n = chain.length, worth = n * 200 * stage; saved_ += n; score += worth + 500 * stage;
  say(n ? `${n} PENGUIN${n > 1 ? 'S' : ''} SAVED` : 'HUT REACHED', `+${(worth + 500 * stage).toLocaleString()}`, 2.4);
  chain.forEach((p, i) => { const w = where(i); strays.push({ ...w, color: p.color, home: true, wait: i * 0.05, vy: 8, vx: 0, vz: 0, turn: 0 }); });
  chain = []; play('hut', n);
  lastGate = gateZ; stage++; gateZ += stageLength(stage); moodTo = MOODS[(stage - 1) % MOODS.length]; wallZ = Math.min(wallZ, S.z - 34);
  for (let i = 0; i < 70; i++) spark(centre(S.z) + fxr(-WIDE, WIDE), fxr(8, 11), lastGate, fxr(-4, 4), fxr(-1, 4), fxr(4, 16), SCARVES[i % 6], fxr(0.8, 1.8), fxr(0.35, 0.8));
}

function update(dt) {
  const steer = steering(), top = 21.5 + Math.min(stage - 1, 7) * 1.35 + hard() * 1.5;
  S.safe -= dt; S.boost = Math.max(0, S.boost - dt * (2.2 + S.boost * 0.28)); S.hopAsked -= dt;
  if (wasPressed('action')) S.hopAsked = 0.14;
  if (S.mode === 'tumble') {
    S.t -= dt; S.tumble += dt * 11; S.vy -= GRAVITY * dt; S.h = Math.max(0, S.h + S.vy * dt); S.x += S.side * 3 * dt; S.z += S.v * dt; S.head = damp(S.head, 0, 5, dt);
    if (S.h === 0 && S.vy < -3) { S.vy *= -0.4; burst(S.x, 0.3, S.z, C.powder, 14, 5, { size: 1.1 }); }
    if (S.t <= 0) { S.mode = 'ski'; S.h = 0; S.vy = 0; S.safe = 1.3; S.v = 9; S.hopAsked = 0; }
  } else {
    const grip = S.mode === 'air' ? 2.2 : 7.5;
    S.head = damp(S.head, steer * 0.86, steer ? grip : grip * 0.8, dt);
    const want = top * (0.72 + 0.28 * Math.cos(S.head) ** 2) + S.boost;
    S.v = S.v < want ? Math.min(want, S.v + (S.boost > 4 ? 26 : 12) * dt) : damp(S.v, want, 1.6, dt);
    S.x += Math.sin(S.head) * S.v * dt; S.z += Math.cos(S.head) * S.v * dt;
    // The banks: soft, deep snow that turns you back and slows you down.
    const over = Math.abs(S.x - centre(S.z)) - WIDE + 0.8;
    if (over > 0) { S.x -= Math.sign(S.x - centre(S.z)) * over * Math.min(1, 5 * dt); if (S.mode === 'ski') S.v = damp(S.v, 13, 1.5 * Math.min(over, 2), dt); }
    if (S.mode === 'ski') {
      let lift = 0;
      for (const k of things) if (k.type === 'kick' && S.z > k.z && S.z < k.z + KICK.long && Math.abs(S.x - k.x) < KICK.wide / 2 + 0.3) { const t = (S.z - k.z) / KICK.long; lift = t * t * KICK.high; S.onKick = k; }
      if (lift === 0 && S.onKick) { if (S.z >= S.onKick.z + KICK.long) { S.h = KICK.high; takeoff(9.5 + S.v * 0.23 + (S.hopAsked > 0 || isHeld('action') ? 2 : 0)); S.hopAsked = 0; play('ramp', S.v); } S.onKick = null; }
      if (S.mode === 'ski') S.h = S.onKick ? lift : damp(S.h, 0, 14, dt);
      if (S.hopAsked > 0 && S.mode === 'ski' && !S.onKick) { S.hopAsked = 0; takeoff(HOP); play('hop'); burst(S.x, 0.2, S.z, C.powder, 10, 4, { size: 0.9 }); }
    } else {
      S.air += dt; S.held = isHeld('action') ? S.held + dt : 0;
      const turning = S.held > 0.15, before = Math.floor(Math.abs(S.rot) / TAU + 0.15);
      S.spin = damp(S.spin, turning ? FLIP : 0, turning ? 16 : 7, dt); S.rot += S.spin * dt;
      if (!turning) { const near = Math.round(S.rot / TAU) * TAU; if (Math.abs(S.rot - near) < 1.25) S.rot = damp(S.rot, near, 6, dt); }
      if (Math.floor(Math.abs(S.rot) / TAU + 0.15) > before) play('whirl', before);
      S.vy -= GRAVITY * dt; S.h += S.vy * dt;
      if (S.h <= 0 && S.vy < 0) landed();
    }
  }
  path.push({ x: S.x, z: S.z, h: S.h }); if (path.length > 900) path.splice(0, 200);

  // The wall of snow. It never falls so far behind that it can be forgotten.
  // It is nearly as fast as the skier: crashes add up, and flips and close calls win the distance back.
  const huts = stage - 1 + (S.z - lastGate) / stageLength(stage), pace = top - 2.6 - 2.6 * Math.exp(-huts / 1.4), g = gap();
  wallZ += (pace + (g > 34 ? (g - 34) * 0.55 : 0)) * dt;
  wallZ = Math.max(wallZ, S.z - FAR_GAP);
  roar = damp(roar, g < 16 ? 1 - g / 16 : 0, 4, dt); if (roar > 0.15) shake = Math.max(shake, roar * 0.28);
  if (g < 1.5) {
    const n = saved_; play('buried'); shake = 1; S.mode = 'gone';
    return endRound(false, { title: 'BURIED', detail: `${n} penguin${n === 1 ? '' : 's'} saved · ${(S.z / 1000).toFixed(1)} km skied${S.bestFlips > 1 ? ` · best trick: ${['', '', 'double', 'triple', 'quadruple'][Math.min(S.bestFlips, 4)]} backflip` : ''}` });
  }
  score += S.v * dt * (1 + chain.length);

  growRows();
  for (const h of hintAt) if (S.z > h.z) { hint(h.key, h.text); h.done = true; }
  hintAt = hintAt.filter(h => !h.done);
  if (S.z > gateZ) reachGate();

  for (const o of things) {
    const dz = o.z - S.z; if (dz > 12 || dz < -12) continue;
    const dx = o.x - S.x;
    if (o.type === 'penguin') {
      const near = Math.hypot(dx, dz);
      if (S.mode !== 'tumble' && near < 7) o.x -= dx * Math.min(1, 3.2 * dt);
      if (S.mode !== 'tumble' && near < 2.7 && S.h < 3.4) { o.gone = true; join(o.color, o.x); }
    } else if (o.type === 'crack') {
      if (S.mode === 'ski' && dz < -0.9 && dz > -o.deep + 0.9 && S.h < 0.4) crash('Jump the crevasse!');
    } else if (o.type !== 'kick' && S.mode !== 'tumble' && !o.down) {
      const reach = o.type === 'log' ? Math.max(0, Math.abs(dx) - o.half) : Math.abs(dx), hit = o.r * (o.type === 'log' ? 1 : o.s) + 0.5;
      if (S.h < o.high * o.s && Math.hypot(reach, dz) < hit) { if (S.safe <= 0) { if (o.type === 'tree') { o.snow = true; burst(o.x, 4, o.z, C.powder, 30, 4, { size: 1.4 }); } crash({ tree: 'That was a tree', rock: 'That was a rock', log: 'Hop over the logs' }[o.type], o.x); } }
      else if (!o.passed && dz < -0.4) { o.passed = true; if (o.type === 'tree' && reach < hit + 1.15 && S.h < 3 && S.safe <= 0) { score += 40 * (1 + chain.length); S.boost = Math.min(17, S.boost + 1.6); play('close', side(o.x)); say('CLOSE', '+' + 40 * (1 + chain.length), 0.7, true); } }
    }
  }
  things = things.filter(o => !o.gone && o.z > wallZ - 14);

  // Snowballs that outrun the wall, from the third stage on.
  if (stage > 2 && (ballWait -= dt) <= 0 && gateZ - S.z > 90) { ballWait = lerp(6, 2.8, hard()) * (0.7 + random() * 0.6); balls.push({ x: inValley(S.x + (random() * 2 - 1) * 13, wallZ, 4), z: wallZ + 1, r: 1.9 + random() * 0.9, v: S.v + 10, roll: 0, h: 5, vy: 3 }); play('snowball', side(balls.at(-1).x)); hint('ball', 'Snowballs! Get out of their way'); }
  for (const b of balls) {
    b.z += b.v * dt; b.x = inValley(b.x, b.z, 3); b.roll += b.v / b.r * dt; b.vy -= 25 * dt; b.h += b.vy * dt; if (b.h < 0) { b.h = 0; b.vy = b.vy < -4 ? -b.vy * 0.45 : 0; }
    if (S.h < b.r * 1.6 && Math.hypot(b.x - S.x, b.z - S.z) < b.r * 0.85 + 0.45) { if (S.safe <= 0 && S.mode !== 'tumble') { crash('Flattened', b.x); b.gone = true; burst(b.x, 1.5, b.z, C.powder, 50, 10, { size: 1.6 }); } }
    for (const o of things) if (o.type === 'tree' && !o.down && Math.hypot(o.x - b.x, o.z - b.z) < b.r + 0.6) { o.down = true; splinter(o.x, 2, o.z, C.bark, 8, 8); play('crack', side(o.x)); }
  }
  balls = balls.filter(b => !b.gone && b.z < S.z + 70);

  // The chain loses its tail to the snow.
  chain.forEach(p => { p.born += dt; });
  while (chain.length && where(chain.length - 1).z < wallZ + 1.2) { const w = where(chain.length - 1), p = chain.pop(); burst(w.x, 1, w.z + 1, p.color, 14, 7, { size: 0.6, vz: 8 }); play('lost', side(w.x)); }
  for (const p of strays) {
    if ((p.wait -= dt) > 0 && p.home) continue;
    p.age = (p.age ?? 0) + dt;
    if (p.home) { const tx = centre(lastGate) + WIDE + 9, tz = lastGate - 4; p.x = damp(p.x, tx, 2.6, dt); p.z = damp(p.z, tz, 2.6, dt); p.vy -= GRAVITY * dt; p.h += p.vy * dt; if (p.h < 0) { p.h = 0; p.vy = 6; } if (p.age > 2.6) p.gone = true; continue; }
    p.x += p.vx * dt; p.x = inValley(p.x, p.z, 1.5); p.z += p.vz * dt; p.vx = damp(p.vx, 0, 1.2, dt); p.vz = damp(p.vz, 5, 1.1, dt); p.vy -= GRAVITY * dt; p.h = Math.max(0, p.h + p.vy * dt); if (p.h === 0) p.vy = Math.max(0, p.vy);
    if (p.wait <= 0 && S.mode !== 'tumble' && Math.hypot(p.x - S.x, p.z - S.z) < 3.1 && S.h < 3.4) { p.gone = true; join(p.color, p.x); }
    if (p.z < wallZ + 1) { p.gone = true; burst(p.x, 1, p.z + 1, p.color, 12, 6, { size: 0.6 }); }
  }
  strays = strays.filter(p => !p.gone);
}

function screenInput(code) { return state === 'over' && overAt < 1.1 && code !== 'Escape'; }

// --- cameras and drawing ---------------------------------------------------------
const eye = { at: new THREE.Vector3(), to: new THREE.Vector3(), fresh: true, swoop: 0 }, _at = new THREE.Vector3(), _to = new THREE.Vector3();
function aimCamera(dt) {
  const t = shared.uTime.value;
  if (state === 'title' || (state === 'help' && _helpFrom === 'title')) {
    _at.set(S.x + 6.5 + Math.sin(t * 0.22) * 2.5, 3.1 + Math.sin(t * 0.31) * 0.5, S.z + 12.5); _to.set(S.x + 1.2, 5.6, S.z - 14);
  } else {
    // In a big jump the eye drops low, so you see how high you are and what is behind you.
    eye.swoop = damp(eye.swoop, state === 'playing' && S.mode === 'air' && S.h > 2.4 ? 1 : 0, S.mode === 'air' ? 2.6 : 4.5, dt);
    const k = eye.swoop, side = lerp(centre(S.z), S.x, 0.62), fast = clamp((S.v - 18) / 25, 0, 1), end = state === 'over' ? smoothstep(overAt, 0, 2.4) : 0;
    _at.set(side, lerp(33 + fast * 4, 22, k) - end * 15, S.z + lerp(38 + fast * 3, 37, k) + end * 4);
    _to.set(side, lerp(0, 2.5, k) + end * 7, S.z + lerp(9 + fast * 3, 4, k) - end * 10);
  }
  if (eye.fresh) { eye.at.copy(_at); eye.to.copy(_to); eye.fresh = false; eye.z = S.z; }
  // Follow the run downhill exactly and ease everything else, or speed would stretch the view.
  const run = S.z - eye.z; eye.z = S.z; eye.at.z += run; eye.to.z += run;
  for (const axis of ['x', 'y', 'z']) { eye.at[axis] = damp(eye.at[axis], _at[axis], 4.5, dt); eye.to[axis] = damp(eye.to[axis], _to[axis], 5, dt); }
  camera.position.copy(eye.at); camera.lookAt(eye.to);
}
function drawTrees(dt, o, pool, y, lean) {
  const front = wallZ + 2.5;
  if (o.z < front || o.down) { if (!o.fall) { splinter(o.x, y + 2, o.z, C.bark, 3, 8); o.fall = 0.01; } o.fall = Math.min(1.5, o.fall + dt * 5); }
  else if (o.z < front + 9) { const w = 1 - (o.z - front) / 9; lean += Math.sin(shared.uTime.value * 23 + o.x) * 0.05 * w + w * 0.12; }
  if (o.fall >= 1.5 && o.z < wallZ - 3) return;
  pool.put(place(o.x, y, o.z, lean + o.fall, 0, 0, o.s));
}
function draw(real) {
  const dt = state === 'paused' ? 0 : real;
  watchSpeed();
  shared.uTime.value = (shared.uTime.value + dt) % 3600; fxTime += dt; sparks.material.uniforms.uTime.value = fxTime; wall.material.uniforms.uTime.value += dt * (0.85 + S.v * 0.012);
  if (state === 'title' || (state === 'help' && _helpFrom === 'title')) {   // an endless easy run behind the title
    const turn = Math.sin(shared.uTime.value * 0.9); S.z += 17 * dt; S.x = centre(S.z) + turn * 3.4; S.head = Math.cos(shared.uTime.value * 0.9) * 0.3; S.v = 17; wallZ = S.z - 21;
    path.push({ x: S.x, z: S.z, h: 0 }); if (path.length > 900) path.splice(0, 200);
    if (!chain.length) chain = SCARVES.slice(0, 4).map(color => ({ color, born: 9, hop: 0 }));
    if (gateZ - S.z < 120) gateZ += 9999;
  }
  if (state === 'over' || state === 'won') { overAt += dt; wallZ += dt * 12 * Math.exp(-overAt * 1.3); }
  if (banner > 0 && (banner -= dt) <= 0) $('banner').classList.remove('show');
  document.body.dataset.state = state;
  if (state === 'playing') { $('partcount').style.opacity = 1; $('parts').textContent = chain.length; $('combo').textContent = chain.length ? ` ×${chain.length + 1}` : ''; $('wave').textContent = `HUT ${stage} · ${Math.max(0, Math.round(gateZ - S.z))} m`; $('gatefill').style.width = clamp((S.z - lastGate) / (gateZ - lastGate), 0, 1) * 100 + '%'; }

  growForest(S.z + 75);
  world.uMood.value.lerp(moodTo, 1 - Math.exp(-dt * 0.8)); world.uFront.value = wallZ;
  floor.position.set(Math.round(centre(S.z) / 2) * 2, 0, Math.round((S.z - 60) / 2) * 2);
  wall.position.set(centre(wallZ), 0, wallZ); wallBack.position.set(centre(wallZ), 0, wallZ - 9);
  aimCamera(dt || real * 0.001);
  sky.position.copy(camera.position); flakes.material.uniforms.uEye.value.copy(camera.position);
  // Shadows follow the run in whole steps, so their edges do not crawl.
  const sz = Math.round(S.z / 2) * 2 - 4, sx = Math.round(centre(S.z) / 2) * 2; sun.target.position.set(sx, 0, sz); sun.position.set(sx - 46, DARK ? 33 : 46, sz - 24);

  // The skier.
  const air = S.mode === 'air' ? 1 : 0, crashing = S.mode === 'tumble', crouch = clamp((S.boost / 17) * 0.7 + S.land * 0.8 + (air && S.held > 0.15 ? 0.9 : 0), 0, 1);
  S.land = Math.max(0, S.land - dt * 4); S.lean = damp(S.lean, S.head, 12, dt); S.crouch = damp(S.crouch ?? 0, crouch, 12, dt);
  rig.root.visible = S.mode !== 'gone'; scarf.m.visible = rig.root.visible;
  rig.root.position.set(S.x, S.h + ground(S.x, S.z) * 0.6, S.z); rig.root.rotation.set(0, S.lean * 1.05, 0); rig.root.scale.setScalar(1.12);
  if (crashing) { rig.flip.rotation.set(S.tumble * 0.9, S.tumble * 0.4, S.tumble * 0.35); } else rig.flip.rotation.set(-S.rot + (S.onKick ? -0.35 : 0), 0, S.lean * -0.62 * (air ? 0.4 : 1));
  const c = S.crouch, flail = crashing ? Math.sin(S.tumble * 3) : 0;
  rig.body.position.y = 1.25 - c * 0.42; rig.body.rotation.set(0.22 + c * 0.55, 0, S.lean * 0.35); rig.head.rotation.set(-0.15 - c * 0.4, -S.lean * 0.5, 0);
  rig.legs.forEach((leg, i) => { const s = i ? 1 : -1; leg.position.y = 1.35 - c * 0.12; leg.rotation.set(-c * 0.1 + flail * s * 0.5, 0, air ? s * 0.05 : 0); leg.position.x = s * (0.42 + (crashing ? 0.15 : 0)); });
  rig.arms.forEach((arm, i) => { const s = i ? 1 : -1; arm.rotation.set(air * -0.5 + c * 0.35 + flail, 0, s * (0.28 + air * 1.0 * (1 - c) + Math.abs(S.lean) * 0.5 + (crashing ? 1 : 0))); });
  if (S.safe > 0 && state === 'playing' && Math.sin(S.safe * 30) > 0.3) rig.root.visible = false;
  if (dt) drawScarf(dt);

  if (dt && S.mode !== 'gone') {
    pressTrack(S.x, S.z, S.lean, S.mode !== 'ski' || S.h > 0.1);
    fxWait -= dt;
    if (fxWait <= 0) {
      fxWait = 0.016;
      if (S.mode === 'ski' && S.h < 0.1) { const hardTurn = Math.abs(S.lean); for (let i = 0; i < 1 + hardTurn * 5; i++) spark(S.x - Math.sign(S.lean) * 0.6 + fxr(-0.4, 0.4), 0.15, S.z + fxr(-1.2, 1), -Math.sign(S.lean) * fxr(1, 9) * hardTurn + fxr(-1, 1), fxr(1, 2 + 6 * hardTurn), S.v * 0.45 + fxr(-2, 2), C.powder, fxr(0.35, 0.8), fxr(0.4, 0.9)); }
      if (S.boost > 3) spark(S.x + fxr(-0.7, 0.7), S.h + fxr(0.4, 2.2), S.z - 1, fxr(-1, 1), fxr(0, 2), S.v * 0.6, hex(i3(fxTime) ? PALETTE.yellow : PALETTE.accent), 0.6, fxr(0.3, 0.7));
      // Powder thrown out ahead of the wall.
      for (let i = 0; i < 4; i++) { const x = centre(wallZ) + fxr(-44, 44); spark(x, fxr(0.5, 3.5), wallZ + fxr(-1, 2.5), fxr(-4, 4), fxr(2, 8), fxr(14, 36), C.powder, fxr(0.6, 1.3), fxr(1, 3)); }
    }
  }
  if (state === 'over' && dt && overAt < 2) for (let i = 0; i < 6; i++) spark(S.x + fxr(-26, 26), fxr(0, 6), wallZ + fxr(-2, 4), fxr(-8, 8), fxr(3, 14), fxr(4, 26), C.powder, fxr(0.8, 1.8), fxr(1.5, 4));

  // Everything that stands on the mountain.
  for (const [key, o] of forest) { if (o.z < wallZ - 8) { forest.delete(key); continue; } drawTrees(dt, o, pools['pine' + o.kind], o.y, -0.1); }
  for (const o of things) {
    if (o.z > S.z + 62) continue;
    if (o.type === 'tree') drawTrees(dt, o, pools['pine' + o.kind], -0.15, -0.1);
    else if (o.type === 'rock') pools['rock' + o.kind].put(place(o.x, 0, o.z, 0, o.turn, 0, o.s));
    else if (o.type === 'log') pools.log.put(place(o.x, 0, o.z, 0, o.turn, 0));
    else if (o.type === 'kick') pools.kick.put(place(o.x, 0, o.z));
    else if (o.type === 'crack') pools.crack.put(place(o.x, 0, o.z + o.deep / 2, 0, 0, 0, WIDE * 2 + 6, 1, o.deep * 1.15));
    else { const hop = Math.abs(Math.sin(shared.uTime.value * 6 + o.turn)), near = o.z - S.z < 30; pools.penguin.put(place(o.x, hop * 0.5, o.z, 0, Math.sin(shared.uTime.value * 3 + o.turn) * 0.5 + (near ? 0 : 0), Math.sin(shared.uTime.value * 6 + o.turn) * 0.12, 1.05), o.color); }
  }
  chain.forEach((p, i) => {
    const w = where(i), next = where(Math.max(0, i - 0.5)), yaw = Math.atan2(next.x - w.x, Math.max(0.1, next.z - w.z)), rise = next.h - w.h, grow = Math.min(1, p.born * 4 + 0.4);
    const jump = p.born < 0.35 ? Math.sin(p.born / 0.35 * Math.PI) * 1.5 : 0, wag = Math.sin(shared.uTime.value * 9 + i) * 0.08;
    pools.penguin.put(_m.compose(_v.set(w.x, w.h + 0.62 + jump, w.z - 0.7), _q.setFromEuler(_e.set(1.36 - clamp(rise, -1, 1) * 0.7, yaw + wag, 0, 'YXZ')), _s.setScalar(grow)), p.color); _e.order = 'XYZ';
    if (dt && w.h < 0.1 && i3(fxTime + i * 0.02)) spark(w.x, 0.1, w.z, fxr(-2, 2), fxr(0.5, 2), S.v * 0.4, C.powder, 0.4, fxr(0.3, 0.6));
  });
  for (const p of strays) pools.penguin.put(place(p.x, p.h + 0.1, p.z, p.home ? 0 : p.h * 1.5, p.turn, p.home ? Math.sin((p.age ?? 0) * 12) * 0.2 : 0), p.color);
  for (const b of balls) { pools.ball.put(place(b.x, b.r + b.h, b.z, b.roll, 0.3, 0, b.r)); if (dt && b.h < 0.2) spark(b.x + fxr(-1, 1), 0.3, b.z - b.r, fxr(-3, 3), fxr(1, 5), b.v * 0.4, C.powder, 0.6, fxr(0.6, 1.4)); }
  for (const z of [gateZ, lastGate]) if (z > 0 && z < S.z + 75 && z > wallZ - 6) { const x = centre(z); pools.arch.put(place(x, 0, z)); const hx = x + WIDE + 12; pools.lodge.put(place(hx, ground(x + WIDE + 8, z) - 0.6, z - 4, 0, -0.5, 0, 1.15)); if (dt && i3(fxTime)) spark(hx + 3, 16, z - 6, 0.5, 3, 0, C.shade, 2.4, 2.2); for (let i = 0; i < 7; i++) pools.penguin.put(place(x + (i % 2 ? 1 : -1) * (WIDE + 2.6 + i * 0.5), 0.3 + Math.abs(Math.sin(shared.uTime.value * 8 + i)) * 0.9, z + 2 + i * 1.3, 0, (i % 2 ? -1 : 1) * 0.6, 0), SCARVES[i % 6]); }
  for (const k of chunks) { k.life -= dt; k.vy -= 18 * dt; k.x += k.vx * dt; k.y = Math.max(0.1, k.y + k.vy * dt); k.z += k.vz * dt; k.rx += k.wx * dt; pools.chunk.put(place(k.x, k.y, k.z, k.rx, k.ry, 0, k.s * Math.min(1, k.life * 3), k.sy, k.s), k.color); }
  chunks = chunks.filter(k => k.life > 0);
  for (const name in pools) pools[name].end();
  if (sparkDirty) { for (const a of Object.values(sparks.geometry.attributes)) a.needsUpdate = true; sparkDirty = false; }
  drawSound(dt);
}
const i3 = t => Math.floor(t * 30) % 3 === 0;

// =============================================================================
