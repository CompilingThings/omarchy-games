// --- bike and rider: the models ----------------------------------------------------------------
const slab = (pts, depth, b = 0.01) => new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(p => new THREE.Vector2(...p))), { depth: depth - 2 * b, bevelEnabled: b > 0, bevelSize: b, bevelThickness: b, bevelSegments: 1 }).translate(0, 0, b - depth / 2);
const rod = (kit, a, b, r, color, { n = 7, open = false, end = r, ...o } = {}) => {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A);
  const g = new THREE.CylinderGeometry(end, r, d.length(), n, 1, open);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
  return kit.add(g, color, { at: A.lerp(B, 0.5).toArray(), ...o });
};
const tube = (pts, r, steps, n = 5) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), steps, r, n);
const decal = pts => new THREE.ShapeGeometry(new THREE.Shape(pts.map(p => new THREE.Vector2(...p))));
const sides = [-1, 1];
const RUBBER = INK.clone().lerp(BLACK, 0.65).lerp(STEEL, 0.026), CHROME = STEEL.clone().lerp(PALE, 0.52), GOLD = mix(P.yellow, P.orange, 0.32);
const GUN = RUBBER.clone().lerp(STEEL, 0.31), DIRT = BARK.clone().lerp(INK, 0.57), race = { tint: 1, glow: 0.13 };
const CLOTH = RUBBER.clone().lerp(STEEL, 0.094);
const onSide = (kit, s) => (g, z, c, o = {}) => kit.add(g, c, { at: [0, 0, z * s], scale: [1, 1, s], ...o });
const grit = (c, p, n, i) => {
  const speck = hash(Math.round(130 * p.getX(i)), Math.round(130 * p.getY(i)) + Math.round(90 * p.getZ(i)));
  return c.lerp(DIRT, 0.085 + 0.79 * speck ** 6).multiplyScalar(0.85 + 0.23 * n.getY(i));
};
const axle = (kit, x, y, z, r, d, c, n = 10, o = {}) => kit.add(cyl(r, r, d, n).rotateX(Math.PI / 2), c, { at: [x, y, z], ...o });
function mxWheel() {
  const wheel = new Kit();
  // Rounded carcass, bead, rolled rim and staggered shoulder blocks.
  wheel.add(lathe([[0.241, -0.04], [0.277, -0.064], [0.306, -0.065], [0.332, -0.042], [0.334, 0.042], [0.306, 0.065], [0.277, 0.064], [0.241, 0.04]], 36).rotateX(Math.PI / 2), RUBBER, {
    paint: (c, p, n, i) => c.lerp(DIRT, 0.22 * hash(p.getX(i), p.getY(i))).multiplyScalar(Math.abs(p.getZ(i)) < 0.044 ? 0.45 : 1.2)
  });
  wheel.add(lathe([[0.248, 0.042], [0.225, 0.035], [0.221, 0], [0.225, -0.035], [0.248, -0.042]], 32).rotateX(Math.PI / 2), GUN, {
    paint: (c, p, n, i) => c.lerp(CHROME, smoothstep(Math.hypot(p.getX(i), p.getY(i)), 0.227, 0.25))
  });
  const block = new THREE.BoxGeometry(0.036, 0.042, 0.041), crown = Math.sqrt(WHEEL ** 2 - 0.021 ** 2) - 0.018;
  for (let i = 0; i < 30; i++) {
    const a = i * TAU / 30, step = i % 2 ? 1 : -1;
    wheel.add(block, RUBBER, { at: [crown * Math.cos(a), crown * Math.sin(a), 0], rot: [0, 0, a], scale: [1, 1, i % 2 ? 1.7 : 1.15], paint: grit });
    for (const s of sides) {
      const b = a + 0.086 * s, r = 0.318 + step * 0.004;
      wheel.add(block.clone().rotateY(-s * 0.72), RUBBER, { at: [r * Math.cos(b), r * Math.sin(b), s * (0.051 - step * 0.004)], rot: [0, 0, b], paint: grit });
    }
  }
  axle(wheel, 0, 0, 0, 0.037, 0.182, GUN, 12);
  for (const s of sides) {
    axle(wheel, 0, 0, s * 0.049, 0.055, 0.015, GOLD);
    for (let i = 0; i < 16; i++) {
      const a = (i + 0.25 * s) * TAU / 16, b = a + (i % 2 ? 1 : -1) * 0.92;
      rod(wheel, [0.049 * Math.cos(b), 0.049 * Math.sin(b), 0.048 * s], [0.225 * Math.cos(a), 0.225 * Math.sin(a), s * 0.009], 0.0045, i % 2 ? CHROME : STEEL, { n: 3, open: true });
    }
    wheel.add(new THREE.RingGeometry(0.229, 0.242, 32), WHITE, { at: [0, 0, 0.042 * s], scale: [1, 1, s], tint: 0.72, glow: 0.39 });
  }
  // Both wheels carry the same floating rotor. The chainwheel sits on the far side.
  const disc = new THREE.RingGeometry(0.087, 0.116, 30);
  for (const s of sides) wheel.add(disc, CHROME, { at: [0, 0, 0.074 + s * 0.002], scale: [1, 1, s] });
  for (let i = 0; i < 6; i++) wheel.add(new THREE.BoxGeometry(0.071, 0.017, 0.007).rotateZ(0.37).translate(0.064, 0, 0), STEEL, { rot: [0, 0, i * TAU / 6], at: [0, 0, 0.074] });
  for (let i = 0; i < 10; i++) {
    const a = TAU * i / 10;
    wheel.add(new THREE.CircleGeometry(0.008, 5), GUN, { at: [0.101 * Math.cos(a), 0.101 * Math.sin(a), 0.077] });
  }
  return wheel.done();
}
function mxFork() {
  const fork = new Kit();
  for (const s of sides) {
    const z = s * 0.116;
    rod(fork, [0, 0.082, z], [0, -0.49, z], 0.038, GOLD, { n: 10 });
    rod(fork, [0, -0.48, z], [0, -0.93, z], 0.026, CHROME, { open: true });
    for (const y of [-0.45, -0.492, 0.077]) fork.add(cyl(0.041, 0.041, 0.023, 8), GUN, { at: [0, y, z] });
    fork.add(slab([[0.001, -0.534], [0.056, -0.494], [0.061, -0.675], [0.04, -0.916], [-0.024, -0.9], [-0.016, -0.758]], 0.086, 0.007), PALE, { at: [0, 0, z], paint: grit });
    fork.add(decal([[-0.018, -0.8], [0.059, -0.596], [0.058, -0.69], [0.04, -0.887], [-0.021, -0.867]]), WHITE, { at: [0, 0, s * 0.161], scale: [1, 1, s], ...race });
    axle(fork, 0, -0.94, z, 0.046, 0.079, GUN);
    axle(fork, 0, -0.94, s * 0.16, 0.024, 0.016, CHROME, 6);
    for (const y of [-0.022, -0.234]) rod(fork, [0, y, z], [0, y, 0], 0.054, GUN, { n: 6 });
  }
  rod(fork, [0, -0.94, 0.101], [-0.084, -0.868, 0.101], 0.022, GUN);
  axle(fork, -0.084, -0.868, 0.133, 0.025, 0.014, GOLD, 8);
  fork.add(box(0.075, 0.109, 0.065, 0.012), GUN, { at: [-0.084, -0.868, 0.099], rot: [0, 0, -0.58] });
  fork.add(tube([[-0.104, -0.87, 0.126], [-0.065, -0.785, 0.16], [0.01, -0.64, 0.169], [-0.066, -0.24, 0.13], [-0.043, 0.097, 0.162], [0.021, 0.175, 0.26]], 0.009, 14), RUBBER);
  return fork.done();
}
function mxArm() {
  const arm = new Kit();
  for (const s of sides) {
    const z = s * 0.108;
    arm.add(slab([[-0.079, -0.1], [-0.052, 0.031], [0.033, 0.041], [0.076, -0.183], [0.039, -0.739], [-0.037, -0.739]], 0.058, 0.009), CHROME, { at: [0, 0, z], paint: grit });
    arm.add(decal([[0.052, -0.194], [0.029, -0.618], [-0.035, -0.51], [-0.066, -0.102]]), GUN, { at: [0, 0, s * 0.139], scale: [1, 1, s] });
    arm.add(box(0.066, 0.112, 0.014, 0.004), GUN, { at: [0, -0.69, s * 0.143] });
    axle(arm, 0, -0.7, s * 0.154, 0.026, 0.025, CHROME, 6);
    rod(arm, [s * 0.05, 0, -0.152], [s * 0.119, -0.7, -0.152], 0.012, GUN, { n: 4 });
  }
  for (const [y, r] of [[0, 0.055], [-0.7, 0.119]]) {
    for (const s of sides) arm.add(new THREE.RingGeometry(r - 0.025, r, 24), GOLD, { at: [0, y, -0.151 + 0.003 * s], scale: [1, 1, s] });
    arm.add(new THREE.TorusGeometry(r, 0.011, 4, y ? 24 : 12), RUBBER, { at: [0, y, -0.151] });
  }
  for (let i = 0; i < 6; i++) arm.add(new THREE.BoxGeometry(0.089, 0.018, 0.012).translate(0.057, 0, 0), GOLD, { at: [0, -0.7, -0.151], rot: [0, 0, i * TAU / 6] });
  for (let i = 0; i < 24; i++) {
    const a = TAU * i / 24;
    arm.add(new THREE.BoxGeometry(0.02, 0.014, 0.019).translate(0.116, 0, 0), STEEL, { at: [0, -0.7, -0.151], rot: [0, 0, a] });
  }
  arm.add(slab([[0.102, -0.196], [0.107, -0.421], [0.045, -0.376], [0.038, -0.231]], 0.044, 0.004), RUBBER, { at: [0, 0, -0.147] });
  arm.add(decal([[0.046, -0.243], [0.032, -0.57], [0.012, -0.484]]), WHITE, { at: [0, 0, 0.141], ...race });
  rod(arm, [0, -0.7, 0.1], [-0.074, -0.62, 0.1], 0.026, GUN);
  axle(arm, -0.081, -0.613, 0.121, 0.023, 0.012, GOLD, 8);
  arm.add(box(0.088, 0.089, 0.057, 0.014), GUN, { at: [-0.074, -0.62, 0.09] });
  arm.add(tube([[-0.088, -0.625, 0.105], [-0.068, -0.463, 0.114], [-0.093, -0.17, 0.111], [-0.062, 0.012, 0.124]], 0.009, 8), RUBBER);
  return arm.done();
}
// Join sections running forwards (y,z) or downwards (x,z).
function sections(rows) {
  const n = rows[0].length, last = n * (rows.length - 1), index = [];
  for (let j = 0; j < last; j += n) for (let i = 0; i < n; i++) {
    const a = i + j, b = (i + 1) % n + j;
    index.push(a, b, a + n, b, b + n, a + n);
  }
  for (let i = 1; i < n - 1; i++) index.push(0, i + 1, i, last, last + i, last + i + 1);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(rows.flat(2), 3)); g.setIndex(index); g.computeVertexNormals();
  return g;
}
function ridge(rows) {
  return sections(rows.map(([x, top, bottom, w]) => {
    const h = top - bottom;
    return [[top, 0], [top - h * 0.12, w * 0.8], [top - h * 0.35, w], [bottom, w * 0.96],
      [bottom, -w * 0.96], [top - h * 0.35, -w], [top - h * 0.12, -w * 0.8]].map(([y, z]) => [x, y, z]);
  }));
}
const seven = () => decal([[-0.5, 0.5], [0.5, 0.5], [0.45, 0.27], [-0.11, -0.5], [-0.49, -0.5], [0.1, 0.24], [-0.54, 0.24]]);
function plastics(body) {
  const edge = (c, p, n, i) => c.multiplyScalar(0.78 + 0.32 * n.getY(i));
  // A continuous crown on each mudguard, tapering to a thin lip.
  body.add(ridge([[-1.023, 0.616, 0.592, 0.064], [-0.97, 0.623, 0.574, 0.096], [-0.78, 0.582, 0.499, 0.118], [-0.57, 0.505, 0.398, 0.136], [-0.33, 0.435, 0.318, 0.13]]), WHITE, { ...race, paint: edge });
  body.add(ridge([[0.37, 0.077, 0.05, 0.056], [0.46, 0.196, 0.108, 0.093], [0.58, 0.26, 0.194, 0.094], [0.81, 0.276, 0.218, 0.107], [0.978, 0.225, 0.173, 0.1], [1.12, 0.13, 0.095, 0.089], [1.153, 0.117, 0.099, 0.061]]), WHITE, { ...race, paint: edge });
  body.add(ridge([[-0.699, 0.548, 0.508, 0.093], [-0.591, 0.533, 0.43, 0.122], [-0.33, 0.478, 0.381, 0.131], [-0.126, 0.466, 0.365, 0.116], [0.049, 0.489, 0.394, 0.106], [0.21, 0.552, 0.429, 0.105], [0.289, 0.576, 0.485, 0.077]]), RUBBER, { paint: edge });
  for (let i = 0; i < 5; i++) {
    const x = -0.508 + i * 0.075, y = 0.469 + 0.33 * (x + 0.154) ** 2;
    body.add(new THREE.BoxGeometry(0.016, 0.018, 0.196), CLOTH, { at: [x, y - 0.009, 0], rot: [0, 0, 0.66 * (x + 0.154)] });
  }
  body.add(slab([[-0.266, 0.38], [0.29, 0.53], [0.402, 0.456], [0.27, 0.234], [-0.137, 0.117]], 0.246, 0.021), GUN);
  body.add(cyl(0.047, 0.05, 0.029), RUBBER, { at: [0.322, 0.536, 0], rot: [0, 0, -0.31] });
  for (const s of sides) {
    const side = onSide(body, s);
    // Inlays follow the creases on the guards.
    side(decal([[-0.966, 0.6], [-0.78, 0.549], [-0.746, 0.51], [-0.829, 0.539]]).rotateY(-0.111), 0.207, PALE);
    side(decal([[0.634, 0.224], [0.809, 0.251], [0.965, 0.205], [0.81, 0.227]]), 0.109, RUBBER);
    side(decal([[0.842, 0.222], [0.989, 0.194], [1.084, 0.135]]).rotateY(0.058), 0.159, PALE);
    side(slab([[-0.745, 0.505], [-0.304, 0.402], [-0.056, 0.381], [-0.107, 0.073], [-0.339, 0.113], [-0.582, 0.28]], 0.056), 0.167, WHITE, race);
    side(decal([[-0.699, 0.479], [-0.304, 0.381], [-0.125, 0.37], [-0.273, 0.126], [-0.354, 0.146], [-0.56, 0.283]]), 0.197, PALE);
    side(decal([[-0.711, 0.49], [-0.396, 0.405], [-0.551, 0.394], [-0.503, 0.328]]), 0.199, RUBBER);
    side(decal([[-0.236, 0.114], [-0.08, 0.358], [-0.114, 0.223]]), 0.199, GOLD);
    body.add(seven(), RUBBER, { at: [-0.355, 0.276, 0.201 * s], scale: [0.163 * s, 0.169, s], rot: [0, 0, -0.145] });
    // Radiator scoops with a recessed throat and a raised diagonal blade.
    side(slab([[-0.103, 0.379], [0.191, 0.496], [0.339, 0.476], [0.472, 0.39], [0.378, 0.156], [0.221, 0.183], [0.044, 0.25]], 0.054), 0.142, RUBBER);
    side(slab([[-0.093, 0.38], [0.205, 0.511], [0.373, 0.466], [0.53, 0.368], [0.29, 0.343], [0.114, 0.287]], 0.049, 0.008), 0.172, WHITE, race);
    side(slab([[-0.037, 0.357], [0.188, 0.391], [0.45, 0.298], [0.498, 0.074], [0.361, 0.108], [0.223, 0.226], [0.057, 0.264]], 0.036, 0.007), 0.193, WHITE, race);
    side(decal([[0.012, 0.352], [0.194, 0.375], [0.44, 0.288], [0.474, 0.144], [0.321, 0.242]]), 0.213, PALE);
    side(decal([[0.081, 0.285], [0.265, 0.265], [0.474, 0.109], [0.362, 0.129], [0.228, 0.231]]), 0.214, RUBBER);
    side(decal([[0.134, 0.456], [0.209, 0.492], [0.453, 0.398]]), 0.199, GOLD);
    side(decal([[0.27, 0.334], [0.3, 0.326], [0.362, 0.253], [0.328, 0.266]]), 0.215, WHITE, race);
    for (const [x, y, z] of [[-0.169, 0.33, 0.198], [0.399, 0.198, 0.213]]) axle(body, x, y, z * s, 0.012, 0.008, GUN, 6);
  }
}
function motor(body) {
  const alloy = STEEL.clone().lerp(GUN, 0.32), bronze = GOLD.clone().lerp(GUN, 0.48);
  // Aluminium spars, cradle rails and subframe.
  for (const s of sides) {
    const z = 0.119 * s;
    body.add(slab([[-0.119, -0.29], [-0.129, 0.167], [0.398, 0.451], [0.423, 0.367], [0.007, 0.075], [-0.032, -0.12], [-0.018, -0.233]], 0.054), CHROME, { at: [0, 0, z], paint: shadeUp(-0.33, 0.17) });
    body.add(tube([[0.42, 0.424, s * 0.044], [0.365, 0.01, z], [0.302, -0.279, z], [0.234, -0.347, z], [-0.056, -0.342, z], [-0.097, -0.24, z]], 0.026, 13, 7), CHROME, { paint: grit });
    rod(body, [-0.094, -0.089, z], [-0.572, 0.396, z], 0.021, alloy);
    rod(body, [-0.624, 0.44, z], [0.027, 0.31, z], 0.022, GUN);
    axle(body, -0.04, -0.2, 0.156 * s, 0.036, 0.035, GUN, 8);
    axle(body, -0.04, -0.2, 0.177 * s, 0.022, 0.014, CHROME, 6);
    // Serrated peg.
    body.add(box(0.092, 0.029, 0.158, 0.005), alloy, { at: [-0.059, -0.317, 0.208 * s], paint: grit });
    for (let i = -1; i <= 1; i++) body.add(new THREE.BoxGeometry(0.017, 0.012, 0.077), GUN, { at: [-0.059 + 0.032 * i, -0.3, 0.241 * s] });
  }
  body.add(slab([[-0.103, -0.379], [0.229, -0.39], [0.326, -0.349], [0.342, -0.169], [0.313, -0.179], [0.286, -0.323], [-0.105, -0.337]], 0.298), RUBBER, { paint: grit });
  body.add(slab([[-0.025, -0.101], [0.088, -0.033], [0.229, -0.069], [0.302, -0.182], [0.244, -0.293], [0.08, -0.318], [-0.025, -0.24]], 0.241, 0.022), alloy, { paint: grit });
  axle(body, 0.082, -0.191, 0, 0.126, 0.283, GUN, 16, { paint: grit });
  axle(body, 0.087, -0.19, 0, 0.108, 0.309, bronze, 16);
  axle(body, 0.087, -0.19, 0, 0.091, 0.328, alloy, 16, { paint: grit });
  axle(body, 0.087, -0.19, 0.165, 0.041, 0.009, GUN);
  axle(body, 0.24, -0.185, 0, 0.058, 0.284, GUN);
  axle(body, 0.24, -0.185, 0, 0.047, 0.302, alloy);
  for (let i = 0; i < 7; i++) {
    const a = TAU * i / 7;
    axle(body, 0.087 + 0.105 * Math.cos(a), -0.19 + 0.105 * Math.sin(a), 0.157, 0.01, 0.011, CHROME, 6);
  }
  const tilt = [0, 0, -0.268];
  body.add(box(0.193, 0.252, 0.19, 0.019), GUN, { at: [0.152, 0.025, 0], rot: tilt });
  for (let i = 0; i < 5; i++) body.add(new THREE.BoxGeometry(0.214, 0.016, 0.212), alloy, { at: [0.134 + i * 0.009, -0.048 + i * 0.033, 0], rot: tilt });
  body.add(box(0.242, 0.087, 0.23, 0.016), CHROME, { at: [0.191, 0.142, 0], rot: tilt });
  body.add(box(0.222, 0.065, 0.224, 0.02), bronze, { at: [0.209, 0.204, 0], rot: tilt });
  body.add(box(0.064, 0.296, 0.314, 0.011), RUBBER, { at: [0.401, 0.163, 0], rot: tilt });
  for (let i = 0; i < 7; i++) body.add(new THREE.BoxGeometry(0.071, 0.013, 0.332), alloy, { at: [0.394 + i * 0.011, 0.036 + i * 0.04, 0], rot: [0, 0, -0.5] });
  // Rear shock with a continuous coil.
  rod(body, [-0.108, 0.234, 0], [-0.249, -0.246, 0], 0.03, GUN);
  const spring = [];
  for (let i = 0; i <= 56; i++) {
    const a = TAU * i / 8, x = 0.052 * Math.cos(a);
    spring.push([-0.126 - 0.113 * i / 56 + x, 0.169 - 0.38 * i / 56 - 0.29 * x, 0.052 * Math.sin(a)]);
  }
  body.add(tube(spring, 0.014, 56, 5), HOT, { glow: 0.28 });
  for (const y of [0.17, -0.21]) body.add(cyl(0.063, 0.063, 0.035), GUN, { at: [-0.177 + 0.294 * y, y, 0], rot: [0, 0, -0.286] });
  rod(body, [-0.248, -0.239, 0], [-0.263, -0.286, 0], 0.046, alloy);
  rod(body, [-0.263, -0.286, 0], [-0.065, -0.242, 0], 0.029, GUN);
  axle(body, -0.258, -0.282, 0, 0.039, 0.176, alloy);
  body.add(tube([[0.221, -0.184, 0.145], [0.292, -0.128, 0.144], [0.316, -0.01, 0.138], [0.393, 0.032, 0.084]], 0.018, 9), RUBBER);
  body.add(tube([[0.053, 0.137, 0.052], [-0.03, 0.098, 0.039], [-0.059, 0.026, 0.076], [-0.02, -0.139, 0.117]], 0.013, 10), GUN);
  rod(body, [-0.609, 0.421, 0.116], [-0.758, 0.362, 0.166], 0.023, GUN);
  // Heat-stained header and stepped silencer.
  body.add(tube([[0.269, 0.107, 0.061], [0.396, 0.059, 0.109], [0.403, -0.069, 0.162], [0.34, -0.12, 0.181], [0.222, -0.055, 0.183], [0.039, 0.013, 0.172], [-0.164, 0.012, 0.166], [-0.383, 0.132, 0.155], [-0.491, 0.216, 0.158]], 0.028, 26, 8), GOLD, {
    paint: (c, p, n, i) => c.lerp(GUN, smoothstep(p.getX(i), 0.283, 0.44) * 0.76).multiplyScalar(0.84 + n.getY(i) * 0.32)
  });
  const pipe = (u, v, r, end, c) => {
    const point = f => [-0.411 - 0.508 * f, 0.163 + 0.294 * f, 0.112 + 0.078 * f];
    rod(body, point(u), point(v), r, c, { end, n: 12 });
  };
  rod(body, [0.111, -0.014, 0.182], [0.211, -0.051, 0.184], 0.038, bronze, { end: 0.034, n: 10 });
  pipe(0, 0.2, 0.03, 0.073, GUN); pipe(0.2, 0.839, 0.073, 0.068, CHROME);
  for (const t of [0.32, 0.758]) pipe(t, t + 0.039, 0.075, 0.075, GUN);
  pipe(0.836, 0.963, 0.069, 0.044, GUN); pipe(0.959, 1, 0.045, 0.044, CHROME); pipe(1, 1.005, 0.033, 0.033, RUBBER);
}
function bikeParts() {
  const body = new Kit();
  plastics(body); motor(body);
  // Front plate faces up the track, tilted back with the fork.
  const plate = [[-0.148, 0.155], [0.148, 0.155], [0.154, -0.068], [0.12, -0.156], [-0.12, -0.156], [-0.154, -0.068]];
  const front = (g, offset, c, o = {}) => body.add(g.rotateY(Math.PI / 2), c, { at: [0.571 + offset, 0.438, 0], rot: [0, 0, 0.249], ...o });
  rod(body, [0.43, 0.456, 0], [0.559, 0.469, 0], 0.043, GUN);
  rod(body, [0.46, 0.505, 0], [0.523, 0.238, 0], 0.046, GUN);
  front(slab(plate, 0.046, 0.009), 0, WHITE, race);
  front(decal(plate), 0.025, PALE, { scale: [1, 0.872, 0.912] });
  front(seven(), 0.03, RUBBER, { scale: [1, 0.204, 0.17] });
  rod(body, [0.42, 0.652, -0.14], [0.42, 0.652, 0.14], 0.035, RUBBER);
  for (const s of sides) {
    rod(body, [0.466, 0.481, s * 0.072], [0.42, 0.654, s * 0.072], 0.024, GUN);
    rod(body, [0.42, 0.648, s * 0.11], [0.436, 0.72, s * 0.248], 0.018, CHROME);
    rod(body, [0.436, 0.72, s * 0.24], [0.409, 0.72, s * 0.415], 0.026, RUBBER);
    rod(body, [0.427, 0.72, s * 0.273], [0.427, 0.72, s * 0.29], 0.042, RUBBER, { n: 9 });
    rod(body, [0.466, 0.719, s * 0.236], [0.5, 0.725, s * 0.402], 0.009, CHROME);
    body.add(ball(0.014, 6, 4), CHROME, { at: [0.5, 0.725, s * 0.402] });
    body.add(box(0.062, 0.057, 0.062, 0.008), GUN, { at: [0.44, 0.72, s * 0.252] });
    body.add(tube([[0.444, 0.715, s * 0.244], [0.524, 0.641, s * 0.149], [0.483, 0.601, s * 0.048], [0.331, 0.668, s * 0.05], [0.308, 0.482, s * 0.066]], 0.007, 13), RUBBER);
    body.add(ridge([[0.449, 0.742, 0.716, 0.047], [0.53, 0.786, 0.69, 0.103], [0.554, 0.764, 0.676, 0.086]]).translate(-0.52, 0, 0), WHITE, { at: [0.52, 0, 0.337 * s], rot: [0, s * 0.46, 0], ...race });
  }
  return { body: body.done(), wheel: mxWheel(), fork: mxFork(), arm: mxArm() };
}
// Parts of the rider hang down from their joint (0) with the front towards +x.
// Elliptical sections: height, fore/aft radius, width radius, centre and fold slope.
function suit(rows, n = 12) {
  return sections(rows.map(([y, r, w, x = 0, slope = 0]) => Array.from({ length: n }, (_, i) => {
    const a = TAU * i / n;
    return [x + Math.cos(a) * r, y + slope * Math.cos(a + 0.55), Math.sin(a) * w];
  })));
}
const seam = (c, p, n, i) => c.multiplyScalar(0.82 + n.getY(i) * 0.29);
function helmet() {
  const head = new Kit(), lens = mix(P.orange, P.yellow, 0.6), flash = hex(P.red);
  head.add(suit([[0.185, 0.042, 0.043, -0.019], [0.171, 0.103, 0.094, -0.019], [0.132, 0.158, 0.132, -0.018], [0.077, 0.184, 0.155, -0.021], [0.023, 0.181, 0.164, -0.031], [-0.057, 0.174, 0.158, -0.029], [-0.114, 0.146, 0.136, -0.018], [-0.154, 0.105, 0.109, -0.003]], 20), PALE, { paint: shadeUp(-0.157, 0.01, 0.46) });
  head.add(suit([[-0.101, 0.15, 0.13, -0.015], [-0.144, 0.131, 0.127], [-0.163, 0.106, 0.1]]), RUBBER);
  head.add(suit([[-0.135, 0.086, 0.083], [-0.185, 0.068, 0.068], [-0.242, 0.061, 0.062]], 10), CLOTH);
  // Brow, wraparound strap and mirrored goggles.
  head.add(suit([[0.055, 0.191, 0.167, -0.027], [0.04, 0.194, 0.173, -0.027], [-0.008, 0.192, 0.172, -0.027]], 16), RUBBER);
  head.add(suit([[0.039, 0.195, 0.175, -0.027], [0.002, 0.195, 0.175, -0.027]], 16), WHITE, race);
  head.add(suit([[0.101, 0.05, 0.104, 0.133], [0.079, 0.089, 0.148, 0.127], [-0.017, 0.085, 0.144, 0.124], [-0.049, 0.065, 0.117, 0.13]], 16), RUBBER);
  head.add(suit([[0.072, 0.084, 0.141, 0.137], [0.055, 0.093, 0.151, 0.135], [0.023, 0.091, 0.152, 0.136], [-0.016, 0.084, 0.139, 0.135]], 16), lens, {
    glow: 0.94, paint: (c, p, n, i) => c.lerp(flash, smoothstep(-p.getY(i), -0.025, 0.017)).lerp(PALE, p.getY(i) > 0.05 && p.getY(i) < 0.06 ? 0.77 : 0)
  });
  head.add(ridge([[-0.223, 0.102, 0.084, 0.078], [-0.16, 0.146, 0.063, 0.112], [-0.078, 0.164, 0.115, 0.128]]), WHITE, race);
  for (const s of sides) {
    head.add(box(0.033, 0.097, 0.026, 0.007), RUBBER, { at: [0.101, 0.028, s * 0.146], rot: [0, 0, -0.172] });
    head.add(decal([[-0.193, 0.108], [-0.139, 0.119], [-0.156, 0.093]]), RUBBER, { at: [0, 0, 0.111 * s], scale: [1, 1, s] });
  }
  // Vented chin bar sweeps in from the cheeks.
  head.add(ridge([[-0.059, -0.052, -0.126, 0.134], [0.024, -0.015, -0.153, 0.155], [0.145, -0.064, -0.167, 0.125], [0.232, -0.029, -0.147, 0.083], [0.269, -0.035, -0.117, 0.049]]), PALE, { paint: seam });
  head.add(box(0.021, 0.061, 0.075, 0.006), RUBBER, { at: [0.263, -0.075, 0], rot: [0, 0, -0.37] });
  for (const s of sides) {
    const side = onSide(head, s);
    side(slab([[-0.134, 0.081], [0.055, 0.133], [0.146, 0.112], [0.047, 0.065]], 0.034, 0.004), 0.135, WHITE, race);
    side(decal([[-0.068, 0.091], [0.058, 0.122], [0.018, 0.093]]), 0.154, RUBBER);
    side(decal([[-0.076, 0.036], [-0.038, 0.036], [-0.009, 0.005], [-0.045, 0.005]]), 0.177, PALE);
    side(slab([[-0.133, -0.043], [-0.066, -0.024], [0.065, -0.071], [0.019, -0.116]], 0.026, 0.003), 0.143, WHITE, race);
    side(decal([[-0.107, -0.043], [-0.051, -0.049], [0.006, -0.095]]), 0.158, RUBBER);
    axle(head, 0.051, 0.092, 0.157 * s, 0.018, 0.013, CHROME, 8);
    for (let i = 0; i < 3; i++) head.add(decal([[0, 0], [0.019, 0.006], [0.002, -0.041], [-0.012, -0.044]]), RUBBER, { at: [0.143 + 0.029 * i, -0.089 + i * 0.009, s * (0.13 - 0.013 * i)], scale: [1, 1, s], rot: [0, 0.466 * s, 0] });
  }
  head.add(ridge([[-0.126, 0.159, 0.128, 0.083], [-0.032, 0.194, 0.136, 0.113], [0.095, 0.174, 0.097, 0.159], [0.192, 0.167, 0.103, 0.157], [0.327, 0.214, 0.183, 0.109], [0.356, 0.217, 0.199, 0.083]]), WHITE, {
    ...race, paint: (c, p, n, i) => c.multiplyScalar(n.getY(i) < -0.25 ? 0.14 : 1)
  });
  return head.done();
}
function jersey() {
  const torso = new Kit();
  torso.add(suit([[0.054, 0.079, 0.096], [0.028, 0.117, 0.17], [-0.037, 0.151, 0.213], [-0.121, 0.166, 0.21, 0.006], [-0.216, 0.151, 0.188, 0.009], [-0.324, 0.125, 0.153, 0.021], [-0.362, 0.133, 0.16, 0.017, 0.016], [-0.381, 0.116, 0.147, 0.016, 0.014], [-0.414, 0.134, 0.161, 0.013, -0.012], [-0.438, 0.125, 0.155, 0.011, -0.009], [-0.483, 0.139, 0.172, 0.006, 0.018], [-0.55, 0.12, 0.144]], 16), WHITE, { ...race, paint: seam });
  torso.add(suit([[0.146, 0.068, 0.066], [0.072, 0.078, 0.077], [0.041, 0.11, 0.107], [0.006, 0.137, 0.144]]), CLOTH);
  torso.add(suit([[-0.473, 0.118, 0.143], [-0.524, 0.148, 0.177], [-0.589, 0.155, 0.192, -0.012], [-0.662, 0.137, 0.177, -0.022], [-0.704, 0.104, 0.141, -0.028], [-0.726, 0.056, 0.079, -0.029]]), CLOTH, { paint: seam });
  torso.add(suit([[-0.485, 0.139, 0.17], [-0.498, 0.15, 0.181], [-0.546, 0.156, 0.188, -0.006]]), RUBBER);
  // Wrap the armour around the ribs, leaving the waist free.
  torso.add(suit([[-0.02, 0.111, 0.132], [-0.078, 0.17, 0.178], [-0.143, 0.193, 0.195], [-0.238, 0.175, 0.188], [-0.29, 0.16, 0.175, 0.007], [-0.343, 0.133, 0.153, 0.018]], 16), RUBBER);
  for (const s of sides) {
    torso.add(slab([[-0.158, -0.075], [-0.042, 0.028], [0.022, 0.031], [0.143, -0.049], [0.104, -0.092], [0.021, -0.027], [-0.069, -0.041], [-0.132, -0.136]], 0.047, 0.006), GUN, { at: [0, 0, 0.125 * s] });
    torso.add(slab([[-0.117, -0.132], [-0.036, -0.162], [0.111, -0.132], [0.085, -0.249], [-0.018, -0.318], [-0.09, -0.25]], 0.048, 0.008), WHITE, { at: [0, 0, s * 0.174], ...race });
    torso.add(decal([[-0.105, -0.176], [0.09, -0.168], [0.046, -0.208], [-0.046, -0.222]]), PALE, { at: [0, 0, s * 0.2], scale: [1, 1, s] });
    torso.add(suit([[-0.05, 0.031, 0.096, 0.138 * s], [-0.103, 0.045, 0.149, 0.143 * s], [-0.167, 0.044, 0.157, 0.15 * s], [-0.274, 0.043, 0.119, 0.133 * s], [-0.323, 0.028, 0.076, 0.121 * s]]), GUN, { paint: seam });
  }
  torso.add(slab([[-0.124, 0.1], [0.124, 0.1], [0.115, -0.038], [0.075, -0.108], [-0.075, -0.108], [-0.115, -0.038]], 0.027, 0.007).rotateY(-Math.PI / 2), RUBBER, { at: [-0.193, -0.18, 0], rot: [0, 0, 0.116] });
  torso.add(seven().rotateY(-Math.PI / 2), PALE, { at: [-0.21, -0.182, 0], rot: [0, 0, 0.116], scale: [1, 0.158, 0.149] });
  torso.add(slab([[-0.119, 0.066], [0.119, 0.066], [0.111, -0.015], [0.042, -0.093], [-0.042, -0.093], [-0.111, -0.015]], 0.032, 0.006).rotateY(Math.PI / 2), CLOTH, { at: [0.187, -0.185, 0], rot: [0, 0, -0.2] });
  for (const y of [-0.163, -0.213]) torso.add(decal([[-0.108, 0.025], [0, -0.007], [0.108, 0.025], [0.083, -0.005], [0, -0.029], [-0.083, -0.005]]).rotateY(Math.PI / 2), WHITE, { at: [0.21 + (y + 0.163) * 0.2, y, 0], rot: [0, 0, -0.22], ...race });
  return torso.done();
}
function sleeves() {
  const upper = new Kit(), fore = new Kit();
  upper.add(suit([[0.076, 0.046, 0.041], [0.046, 0.086, 0.084], [-0.015, 0.104, 0.099], [-0.071, 0.095, 0.091], [-0.147, 0.083, 0.078, 0.005], [-0.18, 0.085, 0.075, 0.006, 0.017], [-0.202, 0.074, 0.069, 0.003, 0.01], [-0.225, 0.077, 0.074, 0.003, -0.009], [-0.253, 0.063, 0.059], [-0.307, 0.044, 0.041]]), WHITE, { ...race, paint: seam });
  upper.add(suit([[-0.062, 0.099, 0.096, 0, 0.024], [-0.103, 0.097, 0.093, 0, 0.024]]), PALE);
  upper.add(suit([[-0.112, 0.094, 0.089, 0, 0.024], [-0.134, 0.092, 0.086, 0, 0.024]]), RUBBER);
  upper.add(suit([[-0.233, 0.074, 0.071, 0.002, -0.011], [-0.27, 0.074, 0.071], [-0.316, 0.062, 0.061], [-0.351, 0.04, 0.04]], 10), CLOTH, { paint: seam });
  fore.add(suit([[-0.082, 0.062, 0.055, 0.002], [-0.138, 0.062, 0.056, 0.004], [-0.184, 0.052, 0.052, 0, 0.01], [-0.197, 0.052, 0.05, 0, 0.008], [-0.22, 0.043, 0.042]]), WHITE, { ...race, paint: seam });
  fore.add(suit([[0.053, 0.045, 0.047, -0.01], [0.01, 0.069, 0.077, -0.01], [-0.056, 0.079, 0.078, -0.004], [-0.082, 0.075, 0.071, -0.002, 0.021]], 10), CLOTH);
  fore.add(suit([[-0.074, 0.082, 0.078, 0, 0.021], [-0.125, 0.073, 0.068, 0, 0.021]], 10), PALE);
  fore.add(suit([[-0.196, 0.058, 0.055], [-0.216, 0.055, 0.054]], 10), RUBBER);
  // Glove, cuff and fingers curled back under the bar.
  fore.add(suit([[-0.212, 0.053, 0.053], [-0.241, 0.052, 0.051], [-0.271, 0.064, 0.06], [-0.311, 0.058, 0.056], [-0.334, 0.041, 0.04]], 10), RUBBER);
  fore.add(suit([[-0.248, 0.037, 0.049, 0.027], [-0.274, 0.041, 0.062, 0.029], [-0.298, 0.04, 0.056, 0.032]], 8), WHITE, race);
  for (let j = 0; j < 4; j++) {
    const z = (j - 1.5) * 0.029;
    fore.add(tube([[0.046, -0.286, z], [0.041, -0.322, z], [0.01, -0.342, z], [-0.024, -0.332, z], [-0.039, -0.311, z]], 0.015, 4, 5), CLOTH, { paint: seam });
  }
  return { upper: upper.done(), fore: fore.done() };
}
function riderParts() {
  const thigh = new Kit(), shin = new Kit();
  thigh.add(suit([[0.083, 0.071, 0.059], [0.031, 0.114, 0.097, -0.009], [-0.059, 0.125, 0.111, -0.007], [-0.152, 0.122, 0.102, 0.003], [-0.241, 0.107, 0.095, 0.009], [-0.286, 0.094, 0.09, 0.007, -0.019], [-0.31, 0.099, 0.092, 0.006, -0.016], [-0.389, 0.086, 0.083], [-0.452, 0.083, 0.079], [-0.494, 0.053, 0.051]]), CLOTH, { paint: seam });
  for (const s of sides) {
    thigh.add(slab([[-0.067, -0.041], [0.061, -0.097], [0.085, -0.184], [0.013, -0.309], [-0.04, -0.25]], 0.047, 0.006), WHITE, { at: [0, 0, s * 0.093], rot: [-0.08 * s, 0, 0], ...race });
    thigh.add(decal([[-0.05, -0.088], [0.071, -0.187], [0.043, -0.238], [-0.018, -0.168]]), PALE, { at: [0, 0, s * 0.119], rot: [-0.08 * s, 0, 0], scale: [1, 1, s] });
  }
  thigh.add(suit([[-0.307, 0.066, 0.059, 0.031], [-0.351, 0.082, 0.089, 0.025], [-0.438, 0.084, 0.089, 0.024], [-0.482, 0.066, 0.076, 0.021], [-0.514, 0.033, 0.042, 0.019]], 10), GUN, { paint: seam });
  shin.add(suit([[0.066, 0.058, 0.06], [0, 0.094, 0.087], [-0.064, 0.081, 0.083], [-0.149, 0.086, 0.078, -0.008], [-0.236, 0.071, 0.066]], 10), CLOTH);
  shin.add(suit([[0.048, 0.038, 0.057, 0.046], [-0.023, 0.06, 0.089, 0.047], [-0.062, 0.053, 0.081, 0.046], [-0.114, 0.029, 0.058, 0.051]], 10), WHITE, { ...race, paint: seam });
  for (const s of sides) {
    shin.add(slab([[-0.038, 0.045], [0.041, 0.064], [0.077, 0.021], [0.072, -0.056], [-0.025, -0.048]], 0.03, 0.004), CLOTH, { at: [0, 0, s * 0.08] });
    shin.add(decal([[-0.033, 0.025], [0.055, 0.034], [0.048, 0.005], [0.002, -0.02]]), WHITE, { at: [0, 0, s * 0.097], scale: [1, 1, s], ...race });
  }
  // Tall boot with shin plate, ankle hinge and upswept toe.
  shin.add(suit([[-0.109, 0.089, 0.084], [-0.142, 0.101, 0.093], [-0.187, 0.103, 0.093], [-0.29, 0.085, 0.078], [-0.362, 0.071, 0.067], [-0.405, 0.079, 0.071, 0.003], [-0.459, 0.086, 0.077, 0.005]], 10), PALE, { paint: grit });
  shin.add(suit([[-0.1, 0.037, 0.057, 0.053], [-0.14, 0.058, 0.084, 0.052], [-0.24, 0.055, 0.074, 0.048], [-0.314, 0.032, 0.054, 0.051]], 10), WHITE, { ...race, paint: seam });
  shin.add(ridge([[-0.084, -0.434, -0.482, 0.059], [-0.049, -0.382, -0.487, 0.078], [0.052, -0.367, -0.492, 0.082], [0.126, -0.417, -0.493, 0.079], [0.204, -0.426, -0.483, 0.071], [0.228, -0.448, -0.473, 0.06]]), PALE, { paint: grit });
  shin.add(ridge([[-0.087, -0.471, -0.506, 0.071], [0.018, -0.471, -0.511, 0.088], [0.153, -0.468, -0.511, 0.088], [0.232, -0.453, -0.49, 0.068]]), RUBBER, { paint: grit });
  for (let i = 0; i < 6; i++) shin.add(new THREE.BoxGeometry(0.025, 0.015, 0.135), CLOTH, { at: [-0.054 + i * 0.041, -0.51, 0], paint: grit });
  for (const s of sides) {
    shin.add(decal([[-0.075, -0.478], [0.177, -0.475], [0.145, -0.489], [-0.048, -0.496]]), GUN, { at: [0, 0, s * 0.089], scale: [1, 1, s] });
    axle(shin, 0, -0.38, 0.072 * s, 0.037, 0.014, GUN, 8);
    axle(shin, 0, -0.38, 0.08 * s, 0.022, 0.009, STEEL, 6);
    for (const [y, w] of [[-0.166, 0.091], [-0.25, 0.084], [-0.324, 0.074], [-0.421, 0.08]]) {
      const x = y < -0.4 ? 0.075 : 0;
      shin.add(new THREE.BoxGeometry(w * 1.69, 0.026, 0.019), RUBBER, { at: [x, y, s * w], rot: [0, 0, -0.163] });
      shin.add(new THREE.BoxGeometry(0.052, 0.019, 0.012), CHROME, { at: [x + 0.019, y - 0.002, s * (w + 0.011)], rot: [0, 0, -0.163] });
    }
  }
  return { torso: jersey(), head: helmet(), ...sleeves(), thigh: thigh.done(), shin: shin.done() };
}
