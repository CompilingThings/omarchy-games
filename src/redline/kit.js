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
    this.mesh.instanceMatrix.clearUpdateRanges(); this.mesh.instanceMatrix.addUpdateRange(0, this.n * 16); this.mesh.instanceMatrix.needsUpdate = this.n > 0;
    if (this.tint) { this.mesh.instanceColor.clearUpdateRanges(); this.mesh.instanceColor.addUpdateRange(0, this.n * 3); this.mesh.instanceColor.needsUpdate = this.n > 0; }
    this.n = 0;
  }
}
const place = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => _m.compose(_v.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(sx, sy, sz));

