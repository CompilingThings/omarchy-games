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
// Faceted surfaces. An optional fourth coordinate sets the light on each corner.
function facets(kit, faces, color, opt = {}, both = false) {
  const pos = [], light = [], lookup = opt.smooth ? new Map() : null, index = [];
  for (const face of faces) for (let i = 2; i < face.length; i++) {
    const a = face[0], b = face[i - 1], d = face[i];
    for (const pt of both ? [a, b, d, a, d, b] : [a, b, d]) {
      const [x, y, z, k = 1] = pt;
      light.push(k);
      if (lookup) {
        const old = lookup.get(pt);
        if (old !== undefined) { index.push(old); continue; }
        lookup.set(pt, pos.length / 3); index.push(pos.length / 3);
      }
      pos.push(x, y, z);
    }
  }
  const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  if (lookup) g.setIndex(index);
  g.computeVertexNormals();
  return kit.add(g, color, { ...opt, paint: (c, p, n, i) => {
    c.multiplyScalar(light[i]); return opt.paint ? opt.paint(c, p, n, i) : c;
  } });
}
// Join horizontal contours from the feet up, winding from +x towards +z.
function contours(rows) {
  const faces = [];
  for (let j = 1; j < rows.length; j++) {
    const lo = rows[j - 1], hi = rows[j], n = Math.max(lo.length, hi.length);
    for (let i = 0; i < n; i++) {
      const k = (i + 1) % n;
      faces.push(lo.length === 1 ? [lo[0], hi[i], hi[k]] : hi.length === 1 ? [lo[i], hi[0], lo[k]] : [lo[i], hi[i], hi[k], lo[k]]);
    }
  }
  return faces;
}
const band = (n, fn) => Array.from({ length: n }, (_, i) => fn(TAU * i / n, i));
function spar(kit, from, to, bottom, top, color, sides = 5, opt = {}, open = true) {
  const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to), d = b.clone().sub(a);
  const g = new THREE.CylinderGeometry(top, bottom, d.length(), sides, 1, open);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
  return kit.add(g, color, { at: a.lerp(b, 0.5).toArray(), ...opt });
}
const MODELS = {
  boulder: rock => seed => {
    const kit = new Kit(), sand = rock === LANDS.mesa.rock, moss = rock === LANDS.pines.rock;
    const dust = sand ? LANDS.mesa.strata : moss ? LEAF : rock.clone().lerp(PALE, 0.24);
    const stone = (...args) => {
      const g = lumpy(...args), p = g.attributes.position;
      for (let i = 0; i < p.count; i++) if (p.getY(i) < 0) p.setY(i, p.getY(i) * 1.28 - 0.22);
      g.computeVertexNormals(); return g;
    };
    const paint = (c, p, n, i) => {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const cover = smoothstep(n.getY(i) + 0.21 * Math.sin(x * 6 + z * 5 + seed), 0.18, 0.98);
      return c.lerp(dust, cover * (moss ? 0.85 : 0.52)).multiplyScalar(0.54 + 0.46 * smoothstep(y, -0.17, 0.81));
    };
    if (sand) {
      // Two halves of a weathered block, split across the bedding.
      const rim = [[0, -0.81], [0.59, -1], [1.04, -0.54], [1.16, 0.24], [0.86, 0.8], [0.35, 1.02], [0, 0.82], [0.055, -0.07]];
      for (const s of [-1, 1]) {
        const h = s < 0 ? 1.5 : 0.86 + 0.31 * hash(seed), m = s < 0 ? 1.05 : 0.93;
        const rows = [[-0.42, 1, 0.5], [0.26, 1.04, 0.95], [0.34, 0.98, 0.7], [0.38, 1.01, 1.09],
          [0.67, 1, 0.92], [0.71, 0.96, 0.61], [0.89, 0.88, 1.06], [1, 0.66, 1.14]].map(([t, r, f]) => {
          const row = rim.map(([x, z], j) => {
            const k = r * (0.88 + 0.25 * hash(j + 3 * s, seed));
            return [s * (x * k * m + 0.025 + 0.021 * t) + 0.14 * t, h * t + 0.12 * z + 0.132 * hash(j, seed), z * k * 1.16, f * (x < 0.1 ? 0.58 : 1)];
          });
          return s < 0 ? row.reverse() : row;
        });
        rows.push([[s * 0.49 + 0.14, h + 0.055, 0, 1.1]]);
        facets(kit, contours(rows), rock.clone().lerp(dust, 0.18), { paint });
      }
    } else {
      kit.add(stone(1.22, 2, 0.83, seed, 0.126), rock, { at: [0, 0.54, 0], paint })
        .add(stone(0.62, 1, 0.79, seed + 4, 0.15), rock, { at: [1.22, 0.21, 0.48], paint });
    }
    kit.add(stone(0.36, 0, 0.72, seed + 8), rock, { at: [-1.1, 0.1, 0.79], paint })
      .add(stone(sand ? 0.48 : 0.24, 0, 0.64, seed + 5), rock, { at: [1.36, 0.13, 0.17], paint });
    return kit.done();
  },
  cactus(kind) {
    const kit = new Kit(), green = mix(P.green, P.cyan, 0.19).lerp(INK, 0.49);
    const stem = (path, side) => {
      const rows = path.map(([x, y, r, tilt, f]) => r === 0 ? [[side * x, y, 0, f]] : band(20, (a, i) => {
        const q = r * (i % 2 ? 0.83 : 1.06), dx = q * Math.cos(a);
        return [side * x + dx * Math.cos(tilt), y - side * dx * Math.sin(tilt), q * Math.sin(a), f * (i % 2 ? 0.47 : 1.39)];
      }));
      facets(kit, contours(rows), green, { paint: (c, p, n, i) => c.lerp(HOT, 0.11 * smoothstep(n.getY(i), 0.25, 1)) });
    };
    const bloom = (x, y, z, i) => {
      const petals = band(10, (a, j) => [x + Math.cos(a) * 0.126, y + (j % 2 ? 0.073 : 0.16), z + Math.sin(a) * 0.126, j % 2 ? 0.6 : 1.28]);
      facets(kit, contours([[[x, y - 0.075, z, 0.48]], petals, [[x, y + 0.061, z]]]), mix(P.red, P.magenta, i % 2 ? 0.32 : 0.74), { glow: 0.38 });
      kit.add(new THREE.OctahedronGeometry(0.069), HOT, { at: [x, y + 0.14, z], glow: 0.51 });
    };
    stem([[0, -0.23, 0.31, 0, 0.55], [0, 1.27, 0.376, 0, 1], [0, 3.98, 0.343, 0, 1.17],
      [0, 4.26, 0.279, 0, 1.3], [0, 4.41, 0.158, 0, 1.36], [0, 4.46, 0, 0, 1.14]], 1);
    for (const [s, y, h] of kind ? [[1, 2, 1.3], [-1, 1.4, 1.7]] : [[-1, 2.2, 1]]) {
      stem([[0.22, y, 0.21, 1.58, 0.51], [0.72, y, 0.243, 1.45, 0.91], [1, y + 0.11, 0.255, 0.76, 1],
        [1.12, y + 0.38, 0.242, 0.12, 1], [1.12, y + h + 0.14, 0.24, 0, 1.21],
        [1.12, y + h + 0.32, 0.16, 0, 1.34], [1.12, y + h + 0.4, 0, 0, 1.1]], s);
      bloom(s * 1.12, y + h + 0.39, 0, kind);
    }
    for (let i = 0; i < 3; i++) bloom(Math.cos(2.1 * i) * 0.171, 4.398, Math.sin(2.1 * i) * 0.171, i);
    return kit.done();
  },
  butte(kind) {
    const L = LANDS.mesa, kit = new Kit(), h = kind ? 19 : 26, width = kind ? 24 : 10.8;
    const profile = [[-0.23, 1.93, 0.57], [0.13, 1.42, 0.94], [0.23, 1.27, 1.05], [0.32, 1.04, 0.8],
      [0.38, 1, 0.67], [0.52, 0.98, 1], [0.54, 0.94, 1.18], [0.56, 0.925, 0.65], [0.59, 0.95, 1],
      [0.68, 0.89, 1], [0.87, 0.87, 0.92], [0.92, 0.793, 0.61], [0.94, 0.823, 1.09], [0.985, 0.805, 1.25], [1, 0.74, 1.11]];
    const rows = profile.map(([t, r, f]) => band(24, (a, i) => {
      const k = r * (1 + 0.16 * Math.sin(a * 3 + kind * 2) + 0.26 * (hash(i, kind) - 0.5)) + 0.028 * Math.sin(4 * a + 7 * t);
      return [Math.cos(a) * width * k, t * h + Math.sin(a * 3 + t) * (t < 0.3 ? 0.81 : 0.26), Math.sin(a) * 12 * k, f * (i % 3 ? 1.03 : 0.78)];
    }));
    rows.push([[0, h * 1.01, 0]]);
    const paint = (c, p, n, i) => c.lerp(L.strata, 0.16 + 0.28 * Math.max(n.getY(i), 0) + 0.16 * Math.sin(p.getY(i) * 1.35));
    facets(kit, contours(rows), L.rock, { paint });
    for (let i = 0; i < 4; i++) {
      const a = i * 0.85 + 0.23, y = h * (0.47 + hash(i, kind) * 0.36);
      const buttress = [[0, 0.46], [0.46, 0.27], [0.93, 0.19], [1, 0.16]].map(([t, r]) =>
        band(6, b => [(Math.cos(a) + Math.cos(b) * r) * width, y * t, (Math.sin(a) + Math.sin(b) * r) * 12, 0.65 + t * 0.44]));
      buttress.push([[width * Math.cos(a), y, 12 * Math.sin(a)]]);
      facets(kit, contours(buttress), L.rock, { paint });
    }
    return kit.done();
  },
  balloon(kind) {
    const kit = new Kit(), silk = [hex([P.red, P.cyan, P.magenta][kind]), hex([P.yellow, P.foreground, P.orange][kind])];
    const profile = [[0.54, 1.94], [0.64, 2.38], [1.32, 3.15], [2.1, 4.03], [2.77, 5.17], [3, 6.32], [2.79, 7.34], [2.25, 8.1], [1.34, 8.75], [0.53, 8.97]];
    const rows = profile.map(([r, y]) => band(36, (a, i) => {
      const k = i % 3 ? 1 : 0.954;
      return [Math.cos(a) * r * k, y, Math.sin(a) * r * k, k === 1 ? 1 : 0.71];
    }));
    rows.push([[0, 9, 0]]);
    const panels = [[], []];
    contours(rows).forEach((face, i) => panels[(Math.floor(i / 3) + (i < 36 ? 1 : 0)) % 2].push(face));
    panels.forEach((faces, i) => facets(kit, faces, silk[i], { smooth: true, glow: 0.22, paint: shadeUp(1.9, 6.3, 0.52) }));
    for (const x of [-0.41, 0.41]) for (const z of [-0.41, 0.41]) spar(kit, [x, 0.69, z], [x * 1.02, 2.08, z * 1.02], 0.039, 0.027, INK, 3);
    return kit.add(box(1, 0.8, 1, 0.09), PLANK, { at: [0, 0.4, 0], paint: shadeUp(0, 0.6) })
      .add(new THREE.BoxGeometry(1.06, 0.12, 1.06), BARK, { at: [0, 0.74, 0] })
      .add(new THREE.OctahedronGeometry(0.26), HOT, { at: [0, 1.52, 0], scale: [1, 1.9, 1], glow: 2 }).done();
  },
  pine(kind) {
    const kit = new Kit(), rand = seeded(421 + kind), height = kind ? 9.02 : 8.15;
    const counts = kind ? [7, 7, 6, 6, 5, 4, 3] : [8, 7, 7, 6, 5, 4];
    const needles = mix(P.green, P.cyan, kind ? 0.46 : 0.21).lerp(INK, DARK ? 0.61 : 0.35);
    const bark = BARK.clone().lerp(INK, 0.67).lerp(LEAF, 0.095);
    spar(kit, [0, -0.45, 0], [0, 2.78, 0], 0.33, 0.16, bark, 7, { paint: (c, p, n, i) => c.multiplyScalar(0.52 + 0.51 * Math.abs(n.getX(i))) });
    const faces = [], below = [];
    // A dark underside on each bough keeps the canopy solid when seen from below.
    counts.forEach((count, j) => {
      const k = j / (counts.length - 1), y = 1.48 + (height - 3.08) * k;
      for (let i = 0; i < count; i++) {
        const a = TAU * (i + rand() * 0.42) / count + j * 2.35, u = Math.cos(a), v = Math.sin(a);
        const r = lerp(kind ? 2.14 : 2.32, 0.59, k ** 1.18) * (0.83 + 0.35 * rand());
        const h = y + 0.54 * (rand() - 0.5), w = r * (0.29 + 0.18 * rand() + k * 0.12);
        const pt = (t, dy, s, f) => [u * r * t - v * w * s, h + dy, v * r * t + u * w * s, f * (0.89 + k * 0.3)];
        const ridge = pt(0.44, 0.84 - 0.18 * k, 0, 0.92);
        const edge = [pt(-0.1, 1.32, 0, 0.45), pt(0.4, 0.26, -1, 0.58), pt(0.82, -0.32 * rand(), -0.94, 1.38),
          pt(0.64, 0.18, -0.39, 0.85), pt(1.05, -0.1 - 0.43 * rand(), -0.02, 1.63),
          pt(0.61, 0.22, 0.4, 0.9), pt(0.82, -0.35 * rand(), 0.97, 1.39)];
        for (let m = 0; m < edge.length; m++) faces.push([ridge, edge[(m + 1) % edge.length], edge[m]]);
        below.push(edge);
      }
    });
    const crown = band(10, (a, i) => [Math.cos(a) * (i % 2 ? 0.41 : 0.18), height - (i % 2 ? 1.54 : 1.12), Math.sin(a) * (i % 2 ? 0.41 : 0.18), i % 2 ? 1.4 : 0.68]);
    facets(kit, below, needles.clone().multiplyScalar(0.64), { smooth: true, limb: 0.026 });
    facets(kit, contours([[[0, height - 1.31, 0]], crown, [[0.06, height, 0, 1.85]]]), needles, { limb: 0.026 });
    return facets(kit, faces, needles, { smooth: true, limb: 0.026, paint: (c, p, n, i) => c.lerp(HOT, 0.08 * smoothstep(Math.hypot(p.getX(i), p.getZ(i)), 0.6, 2.3)).multiplyScalar(n.getY(i) < 0 ? 0.74 : 1) }).done();
  },
  birch() {
    const kit = new Kit(), rand = seeded(135), wood = PALE.clone().lerp(STEEL, 0.22);
    const center = y => [0.13 * Math.sin(y * 1.41), y, 0.05 * y], radius = y => 0.19 - 0.023 * y;
    const rows = [0, 1, 2, 3, 4, 5, 6.5].map(y => band(6, a => [center(y)[0] + radius(y) * Math.cos(a), y, center(y)[2] + radius(y) * Math.sin(a)]));
    facets(kit, contours(rows), wood, { paint: (c, p, n, i) => c.multiplyScalar(0.72 + 0.28 * Math.sin(p.getY(i) * 0.68)) });
    const marks = [];
    for (let i = 0; i < 28; i++) {
      const y = i % 4, j = (i + Math.floor(i / 4)) % 6, t = 0.1 + rand() * 0.78, w = 0.45 + rand() * 0.75;
      const on = (s, dt) => {
        const pt = (l, k) => lerp(rows[y][l][k], rows[y + 1][l][k], t + dt);
        const a = (j + 0.5) * TAU / 6;
        return [0.006 * Math.cos(a), 0, 0.006 * Math.sin(a)].map((d, k) => d + lerp(pt(j, k), pt((j + 1) % 6, k), s));
      };
      marks.push([on(0, 0), on(0, 0.04 + 0.076 * rand()), on(w, 0.036)]);
    }
    facets(kit, marks, INK.clone().lerp(wood, 0.12));
    for (let i = 0; i < 8; i++) {
      const a = i * 2.4, y = i === 7 ? 6.64 : 3.94 + i * 0.38, r = i === 7 ? 0 : 1.1 - i * 0.1;
      const u = Math.cos(a), v = Math.sin(a), mid = [u * r * 0.6, y - 0.71, v * r * 0.6], tip = [u * r, y, v * r];
      if (i < 7) {
        spar(kit, center(y - 1.94), mid, 0.09, 0.054, wood, 3);
        spar(kit, mid, tip, 0.059, 0.025, STEEL, 3);
      }
      const leaf = mix(P.green, P.yellow, 0.07 + rand() * 0.21).lerp(INK, 0.12);
      const spray = (x, h, z, size, n) => {
        const edge = band(n, (b, j) => {
          const d = (j % 2 ? 0.66 : 0.91) + 0.24 * rand();
          return [x + size * d * Math.cos(a + b), h - size * (d - 0.61 + 0.31 * rand()), z + size * d * Math.sin(a + b), 0.52 + d * 0.43];
        });
        const rows = [[[x, h - size * 0.64, z, 0.29]], edge];
        if (n === 8) rows.push(band(n, (b, j) => [x + size * 0.73 * Math.cos(a + b + 0.24),
          h + size * (0.12 + 0.32 * rand()), z + size * 0.73 * Math.sin(a + b + 0.24), 0.84 + hash(i, j) * 0.35]));
        rows.push([[x - 0.14, h + size * 0.61, z, 1.38]]);
        return contours(rows);
      };
      const faces = spray(0, 0, 0, 0.97, 8);
      for (const s of [-1, 1]) faces.push(...spray(0.48 * u - s * v * 0.47, -0.31 - rand() * 0.31, 0.48 * v + s * u * 0.47, 0.57, 5));
      facets(kit, faces, leaf, { at: tip, smooth: true, limb: 0.039, paint: (c, p, n, j) => c.multiplyScalar(0.72 + Math.max(0, n.getY(j)) * 0.37) });
    }
    return kit.done();
  },
  fern() {
    const kit = new Kit(), rand = seeded(35);
    for (let i = 0; i < 8; i++) {
      const a = i * 2.4, h = 0.44 + 0.24 * rand(), r = 0.67 + 0.46 * rand(), faces = [];
      const pt = (t, w, f) => [w, h * Math.sin(2.41 * t) - Math.abs(w) * 0.44, r * t, f * (0.48 + t * 0.71)];
      for (let j = 0; j < 5; j++) {
        const t = j / 5, w = 0.18 * Math.sin((t + 0.14) * Math.PI);
        for (const s of [-1, 1]) faces.push([pt(t, 0, 1.23), pt(t + 0.2, 0, 1.18), pt(t + 0.29, s * w * 0.87, 0.86), pt(t + 0.18, s * w, 1.1)]);
      }
      facets(kit, faces, mix(P.green, P.yellow, 0.07 + rand() * 0.13).lerp(INK, 0.24), { rot: [0, a, 0], limb: 0.19, glow: 0.08 }, true);
    }
    return kit.done();
  },
  log() {
    const kit = new Kit(), rind = BARK.clone().lerp(INK, 0.26);
    const rows = [-2.5, 0, 2.5].map(y => band(12, (a, i) => {
      const r = 0.445 + 0.012 * y + 0.068 * (hash(i, 5) - 0.5);
      return [Math.cos(a) * r, y, Math.sin(a) * r, 0.56 + hash(i, 6) * 0.66];
    }));
    const opt = { rot: [0, 0, Math.PI / 2], at: [0, 0.4, 0] };
    facets(kit, contours(rows), rind, { ...opt, paint: (c, p, n, i) => c.lerp(LEAF, 0.79 * smoothstep(n.getY(i), 0.32, 0.93)) });
    for (const s of [-1, 1]) {
      const edge = rows[s === 1 ? 2 : 0], rings = [edge.map(([x, y, z]) => [x, y, z, 0.28]), edge.map(([x, y, z]) => [0.82 * x, y - 0.015 * s, 0.82 * z, 1.37]), [[0.04, 2.48 * s, 0, 0.57]]];
      facets(kit, contours(s > 0 ? rings : rings.reverse()), PLANK.clone().lerp(PALE, 0.23), opt);
    }
    spar(kit, [-0.94, 0.64, 0], [-1.28, 1.02, 0.12], 0.15, 0.075, rind, 5, {}, false);
    spar(kit, [1.05, 0.54, 0.31], [1.29, 0.76, 0.58], 0.12, 0.054, rind, 5, {}, false);
    return kit.done();
  },
  palm(kind) {
    const kit = new Kit(), high = 6.5 + kind * 1.6, lean = 1.5 - kind * 2.6, limb = 0.024;
    const fiber = PLANK.clone().lerp(STEEL, 0.28).lerp(HOT, 0.09), rows = [];
    for (let i = 0; i <= 16; i++) {
      const t = (i + (i % 2 ? 0.72 : 0)) / 16, r = 0.165 + 0.115 * (1 - t) ** 3 + (i % 2 ? 0.025 : 0);
      rows.push(band(7, a => [lean * t * t + Math.cos(a) * r, high * t - 0.07 * Math.cos(a) * t * lean, Math.sin(a) * r, i % 2 ? 1.17 : 0.61]));
    }
    facets(kit, contours(rows), fiber, { limb });
    for (let i = 0; i < 11; i++) {
      const a = i * 2.4 + kind, dry = i >= 9, steps = dry ? 4 : 6, reach = dry ? 1.28 : 3.37 - hash(i, 3) * 0.53;
      const drop = dry ? 1.94 + hash(i) * 0.45 : 1.21 + hash(i, 5) * 1.43, faces = [];
      const point = (t, w, f) => [w + Math.sin(t * 3) * 0.17, Math.sin(t * 2.02) * (dry ? 0.33 : 1.01) - t * t * drop - Math.abs(w) * 0.74, t * reach, f];
      for (let j = 0; j < steps; j++) {
        const t = j / steps, d = 1 / steps;
        for (const s of [-1, 1]) {
          const w = (dry ? 0.25 : 0.46) * s * Math.sin(Math.PI * (0.07 + t * 0.97));
          const rib = point(t, 0, 0.68 + t);
          if (j === steps - 1) faces.push([rib, point(1.05, 0, 1.28), point(t + d * 0.34, w, 0.93)]);
          else faces.push([rib, point(t + d, 0, 1 + t * 0.4), point(t + d * 1.35, w * 0.87, 0.7), point(t + d * 0.87, w, 1.07)]);
        }
      }
      const green = mix(P.green, P.yellow, 0.05 + 0.18 * hash(i, 7)).lerp(INK, 0.25);
      facets(kit, faces, dry ? fiber.clone().lerp(HOT, 0.45) : green, { at: [lean, high, 0], rot: [0, a, 0], limb, glow: 0.09 }, true);
    }
    for (let i = 0; i < 3; i++) kit.add(new THREE.OctahedronGeometry(0.218), BARK, { at: [lean + Math.cos(i * 2.1) * 0.22, high - 0.18, Math.sin(i * 2.1) * 0.22], scale: [1, 1.22, 1], limb });
    return kit.done();
  },
  parasol(kind) {
    const kit = new Kit(), stripe = TEAM[kind % 4];
    spar(kit, [0, 0, 0], [0, 2.9, 0], 0.053, 0.039, PALE, 6);
    const panels = [[], []], rim = band(16, (a, i) => [Math.cos(a) * 1.49, i % 2 ? 2.35 : 2.29, Math.sin(a) * 1.49, i % 2 ? 1 : 0.78]);
    const mid = band(16, a => [Math.cos(a) * 0.72, 2.74, Math.sin(a) * 0.72]);
    const skirt = rim.map(([x, y, z], i) => [x, y - (i % 2 ? 0.19 : 0.08), z, 0.57]);
    contours([skirt, rim, mid, [[0, 2.9, 0]]]).forEach((face, i) => panels[(i >> 1) % 2].push(face));
    panels.forEach((faces, i) => facets(kit, faces, i ? stripe : PALE, {}, true));
    kit.add(new THREE.BoxGeometry(0.9, 0.06, 2), stripe, { at: [1.5, 0.12, 0.3], rot: [0, 0.3, 0] });
    kit.add(new THREE.PlaneGeometry(0.83, 0.27).rotateX(-Math.PI / 2), PALE, { at: [1.29, 0.155, -0.38], rot: [0, 0.3, 0] });
    return kit.add(new THREE.SphereGeometry(1, 6, 4), HOT, { at: [-1.7, 1, -0.4], scale: [0.29, 1.15, 0.09], rot: [0.21, 0.3, 0.09],
      paint: (c, p, n, i) => Math.abs(p.getY(i) - 1) > 0.69 ? c.copy(stripe) : c }).done();
  },
  boat(kind) {
    const kit = new Kit(), red = hex(P.red), trim = kind ? HOT : hex(P.orange);
    const hull = (h, w, l) => band(12, a => {
      const x = Math.cos(a);
      return [0.32 + x * l, h + 0.19 * x * x, w * Math.sin(a) * (1 - 0.36 * x)];
    });
    const rows = [hull(-0.59, 0.66, 2.52), hull(0.15, 0.84, 3.22), hull(0.8, 0.95, 3.54), hull(0.97, 0.95, 3.63), hull(1.11, 0.92, 3.65)];
    facets(kit, contours(rows.slice(0, 3)), kind ? red : PALE, { paint: shadeUp(-0.48, 1, 0.58) });
    facets(kit, contours(rows.slice(2, 4)), INK);
    facets(kit, contours([rows[3], rows[4], [[0, 1.12, 0]]]), PALE);
    kit.add(box(2.11, 0.52, 1.34, 0.13), PALE, { at: [-0.36, 1.23, 0], paint: shadeUp(1.16, 1.48) });
    kit.add(new THREE.BoxGeometry(1.54, 0.21, 1.36), INK, { at: [-0.45, 1.29, 0] });
    spar(kit, [0.2, 1.04, 0], [0.2, 7.7, 0], 0.086, 0.055, STEEL, 6);
    spar(kit, [0.2, 1.72, 0], [-2.83, 1.86, 0], 0.052, 0.052, BARK);
    spar(kit, [0.2, 7.36, 0], [3.76, 1.29, 0], 0.027, 0.027, STEEL, 3);
    for (const s of [-1, 1]) {
      const sail = [[], []], pt = (i, j) => {
        const t = i / 5, q = j / 5;
        return [0.2 + s * (0.13 + q * 2.89), 1.81 + t * (s < 0 ? 5.66 : 4.77) - 0.12 * s * q,
          1.73 * q * (1 - t - q) + 0.46 * t * (1 - t), 0.72 + 0.39 * t];
      };
      for (let i = 0; i < 5; i++) for (let j = 0; j < 5 - i; j++) {
        const face = [pt(i, j), pt(i + 1, j)];
        if (j + i < 4) face.push(pt(i + 1, j + 1));
        face.push(pt(i, j + 1));
        sail[i === (s > 0 ? 1 : 2) ? 1 : 0].push(face);
      }
      sail.forEach((faces, j) => facets(kit, faces, j === (s > 0 ? 1 : 0) ? PALE : trim, { glow: 0.16 }, true));
    }
    return facets(kit, [[[0.2, 7.69, 0], [-0.87, 7.48, 0.13], [0.2, 7.23, 0]]], red, { glow: 0.42 }, true).done();
  },
  stand() {                                                          // one 16 m piece of the grandstand
    const kit = new Kit(), concrete = STEEL.clone().lerp(INK, 0.66), strip = hex(P.accent);
    const beam = (w, h, d, color, at, glow = 0) => kit.add(new THREE.BoxGeometry(w, h, d), color, { at, glow });
    for (let i = 0; i < 13; i++) {
      const y = i * 1.15 + 0.4, z = -i * 1.75;
      kit.add(new THREE.BoxGeometry(16, 1.25, 1.8), concrete, { at: [0, y, z], paint: shadeUp(y - 0.5, y + 0.63, 0.66) });
      beam(16, 0.12, 0.18, STEEL, [0, y + 0.55, z + 0.88]);
      if (i < 12) {
        beam(0.93, 0.14, 1.71, INK, [-7.53, y + 0.69, z]);
        beam(0.88, 0.056, 0.15, HOT, [-7.53, y + 0.74, z + 0.82], 0.25);
        beam(0.93, 0.59, 0.84, concrete, [-7.53, y + 0.98, z - 0.45]);
        if (!(i % 3)) beam(0.09, 1.12, 0.09, STEEL, [-7, y + 1.2, z]);
      }
    }
    spar(kit, [-7, 2.1, 0.42], [-7, 15.81, -20.45], 0.074, 0.074, STEEL, 5);
    kit.add(box(16, 2, 0.3, 0.05), INK, { at: [0, 0.6, 1.1] });
    beam(16, 0.12, 0.34, strip, [0, 1.66, 1.1], 1.3);
    for (let x = -8; x < 8; x += 4) {
      beam(3.92, 1.12, 0.08, concrete, [x + 2, 0.79, 1.27]);
      beam(3.86, 0.16, 0.1, INK, [x + 2, 0.55, 1.29]);
      for (let i = 0; i < 2; i++) kit.add(new THREE.BoxGeometry(0.24, 0.78, 0.08), strip, { at: [x + 0.42 + i * 0.42, 0.85, 1.34], rot: [0, 0, -0.51], glow: 0.35 });
    }
    kit.add(box(16, 0.5, 9, 0.1), INK, { at: [0, 24, -18], rot: [0.12, 0, 0] });
    beam(16, 0.14, 0.2, strip, [0, 23.5, -13.5], 1.8);
    beam(16, 0.17, 0.17, STEEL, [0, 21.95, -14]);
    beam(0.42, 11, 0.42, STEEL, [-7.7, 19, -21]);
    spar(kit, [-7.7, 17.6, -21], [-7.7, 23.2, -14], 0.17, 0.17, STEEL, 5);
    for (let i = 0; i < 8; i++) {
      const x = i * 2 - 8;
      spar(kit, [x, i % 2 ? 22 : 23.3, -14], [x + 2, i % 2 ? 23.3 : 22, -14], 0.085, 0.085, STEEL, 4);
      beam(1.47, 0.16, 0.19, PALE, [x + 1, 22.97, -13.8], 1.14);
    }
    return kit.done();
  },
  tower() {
    const kit = new Kit(), steel = STEEL.clone().lerp(INK, 0.29), lamp = hex(P.blue).lerp(PALE, 0.79);
    for (const s of [-1, 1]) {
      spar(kit, [s * 0.51, 0, 0], [s * 0.33, 25, 0], 0.135, 0.086, steel, 6);
      spar(kit, [s * 0.36, 21.6, 0], [s * 2.61, 23.98, -0.46], 0.12, 0.095, steel);
    }
    for (let i = 0; i < 15; i++) {
      const x = (i % 2 ? 1 : -1) * (0.51 - 0.011 * i);
      spar(kit, [x, i * 1.56, 0], [-x, (i + 1) * 1.56, 0], 0.058, 0.058, STEEL, 4);
    }
    kit.add(box(6, 3.6, 0.42, 0.1), INK, { at: [0, 25.4, 0], rot: [0.35, 0, 0] });
    for (let y = -1; y <= 1; y++) for (let x = -2; x <= 2; x++) {
      const at = [x * 1.12, 25.4 + y * 1.04 - 0.09, y * 0.38 + 0.24], rot = [Math.PI / 2 + 0.35, 0, 0];
      kit.add(lathe([[0.35, -0.12], [0.51, 0.24], [0.429, 0.24], [0.35, 0.11]], 10), STEEL, { at, rot });
      kit.add(new THREE.CircleGeometry(0.418, 10).rotateX(-Math.PI / 2).translate(0, 0.204, 0), lamp, { at, rot, glow: 2.42,
        paint: (c, p, n, i) => c.multiplyScalar(i % 3 ? 0.73 : 1.19) });
    }
    return kit.done();
  },
  tyres() {
    const kit = new Kit(), rubber = INK.clone().lerp(STEEL, 0.1);
    const profile = [[0.26, -0.13], [0.49, -0.16], [0.57, -0.11], [0.581, 0.08], [0.526, 0.144], [0.32, 0.16], [0.253, 0.12], [0.26, -0.13]];
    for (let i = 0; i < 4; i++) {
      const at = [0.04 * Math.sin(i * 3), 0.18 + i * 0.33, 0.04 * Math.cos(i * 5)];
      const paint = i === 3 ? hex(P.red) : i === 1 ? PALE : rubber;
      kit.add(lathe(profile, 16), paint, { at, paint: (c, p, n, v) => {
        const r = Math.hypot(p.getX(v) - at[0], p.getZ(v) - at[2]);
        return c.lerp(INK, 0.76 * (1 - smoothstep(r, 0.29, 0.48))).multiplyScalar(0.48 + 0.52 * smoothstep(p.getY(v) - at[1], -0.14, 0.045));
      } });
      for (let j = 0; j < 16; j++) {
        const a = (j + 0.5) * TAU / 16;
        kit.add(new THREE.BoxGeometry(0.144, 0.173, 0.036), paint.clone().lerp(STEEL, 0.12), {
          at: [at[0] + 0.571 * Math.sin(a), at[1], at[2] + 0.571 * Math.cos(a)], rot: [0, a, j % 2 ? 0.23 : -0.23] });
      }
    }
    return kit.done();
  },
  hay() {
    const kit = new Kit(), straw = mix(P.yellow, P.orange, 0.28).lerp(INK, 0.13);
    kit.add(box(1.9, 0.95, 1, 0.12), straw, { at: [0, 0.46, 0], paint: (c, p, n, i) =>
      c.multiplyScalar(0.47 + 0.55 * p.getY(i) + 0.24 * hash(Math.round(p.getX(i) * 9), Math.round(p.getY(i) * 9 + p.getZ(i) * 5))) });
    kit.add(box(0.076, 0.98, 1.026, 0.023), hex(P.red), { at: [0.5, 0.46, 0], mirror: true, paint: shadeUp(0, 0.84) });
    const flecks = [];
    for (let i = 0; i < 68; i++) {
      const s = i % 2 ? 1 : -1, x = hash(i, 4) * 1.5 - 0.79, y = 0.14 + hash(i, 8) * 0.63, z = s * 0.503;
      const tri = [[x, y, z], [x + 0.057 + hash(i) * 0.13, y + hash(i, 2) * 0.118 - 0.052, z], [x, y + 0.023, z]];
      flecks.push(s < 0 ? tri.reverse() : tri);
    }
    return facets(kit, flecks, straw, { paint: (c, p, n, j) => c.multiplyScalar(j % 9 < 3 ? 0.39 : 1.45) }).done();
  },
  spike(kind) {
    const kit = new Kit(), rand = seeded(712 + kind), r = 0.645, basalt = LANDS.volcano.rock.clone().lerp(INK, DARK ? 0.16 : 0.72);
    const lava = mix(P.red, P.orange, 0.54), cracks = [];
    for (let i = 0; i < 7; i++) {
      const a = (i + 0.5) * TAU / 6, x = i ? Math.cos(a) * 1.121 : 0, z = i ? Math.sin(a) * 1.121 : 0;
      const h = i ? 1.76 + 3.49 * rand() : kind ? 6.08 : 5.72;
      const point = (b, y, d, f) => [x + Math.cos(b) * d + 0.033 * y, y, z + Math.sin(b) * d, f];
      const rows = [[-0.37, 1, 0.42], [0.27, 1, 0.65], [0.8, 0.99, 0.45], [h - 0.59, 0.985, 1],
        [h - 0.53, 0.958, 0.64], [h - 0.49, 0.985, 1], [h - 0.089, 0.978, 1.16], [h, 0.86, 1.43]].map(([y, k, f]) =>
        band(6, (b, j) => point(b, y + (y > 1 ? 0.13 * (hash(j, i) - 0.5) : 0), r * k, f)));
      rows.push([point(0, h, 0, 1.31)]);
      facets(kit, contours(rows), basalt, { paint: (c, p, n, j) => c.lerp(STEEL, 0.21 * Math.max(n.getY(j), 0)).lerp(lava, 0.42 * (1 - smoothstep(p.getY(j), -0.1, 0.87))) });
      if (!i) continue;
      for (let k = -1; k <= 1; k++) {
        if (rand() < 0.23) continue;
        const b = a + k * TAU / 6, reach = 0.33 + rand() * 1.19;
        const fissure = (t, y) => {
          const p = point(b, y, 0.564, 1.22 - y * 0.44);
          p[0] -= Math.sin(b) * t; p[2] += Math.cos(b) * t;
          return p;
        };
        const path = [[rand() * 0.36 - 0.18, -0.35, 0.061], [rand() * 0.46 - 0.23, 0.15, 0.042],
          [rand() * 0.51 - 0.255, reach * 0.54, 0.025], [rand() * 0.51 - 0.255, reach * 0.78, 0.012]];
        const edges = path.map(([x, y, w]) => [fissure(x - w, y), fissure(x + w, y)]);
        for (let j = 1; j < edges.length; j++) cracks.push([edges[j - 1][0], ...edges[j], edges[j - 1][1]]);
        cracks.push([edges[3][0], fissure(rand() * 0.6 - 0.3, reach), edges[3][1]]);
        const side = path[2][0] < path[1][0] ? 1 : -1;
        cracks.push([edges[1][0], fissure(side * 0.312, reach * 0.45 + 0.1), edges[1][1]]);
      }
    }
    return facets(kit, cracks, lava, { glow: 1.84 }).done();
  },
  deadtree() {
    const kit = new Kit(), rand = seeded(234), char = INK.clone().lerp(STEEL, 0.17);
    const wood = (a, b, r, t, n = 5) => spar(kit, a, b, r, t, char, n, { paint: (c, p, normal, i) =>
      c.lerp(BARK, 0.19 * (1 - smoothstep(p.getY(i), 0, 1.2))).lerp(STEEL, 0.15 * Math.max(0, normal.getY(i))) }, false);
    const trunk = [[0, 0, 0], [0.14, 1.27, 0.08], [-0.12, 2.26, 0], [0.24, 3.08, -0.06], [0.13, 3.9, 0.09], [0.52, 4.75, 0.08]];
    for (let i = 1; i < trunk.length; i++) wood(trunk[i - 1], trunk[i], 0.312 - i * 0.052, 0.273 - i * 0.049, 7);
    for (let i = 0; i < 6; i++) {
      const a = i * 2.4, x = Math.cos(a), z = Math.sin(a), base = trunk[1 + Math.floor(i / 2)];
      const pt = (r, y, w) => [base[0] + x * r - z * w, base[1] + y, base[2] + z * r + x * w];
      wood([0, 0.56, 0], [x * 0.64, -0.036, z * 0.64], 0.145, 0.055);
      const fork = pt(0.57, 0.34 + rand() * 0.42, 0), elbow = pt(0.74, 1.01, 0.17);
      wood(base, fork, 0.124, 0.084);
      wood(fork, elbow, 0.086, 0.051);
      wood(elbow, pt(0.95 + rand() * 0.26, 1.33 + rand() * 0.29, 0.06), 0.06, 0.012, 4);
      wood(elbow, pt(0.66, 1.12 + rand() * 0.28, 0.42), 0.044, 0.013, 4);
      const spur = pt(1.04, 0.67, -0.23);
      wood(fork, spur, 0.065, 0.035, 4);
      wood(spur, pt(1.3, 1.19, -0.24), 0.042, 0.009, 4);
    }
    return kit.done();
  },
  cone() {
    const kit = new Kit(), ember = hex(P.red), ash = LANDS.volcano.rock.clone().lerp(INK, DARK ? 0.1 : 0.67);
    const profile = [[46, 0], [36, 5], [30, 9], [24, 14], [19, 20], [15, 25], [11, 32], [9.3, 34], [7.5, 38], [6, 37], [4.5, 33]];
    const rows = profile.map(([r, y], j) => band(56, (a, i) => {
      const b = a + 0.089 * Math.sin(5 * a + 0.81 * j), k = r * (0.88 + 0.226 * hash(i, 1) + 0.039 * Math.cos(3 * a + j));
      return [Math.cos(b) * k, y + (hash(i, j) - 0.5) * 1.56, Math.sin(b) * k, 0.66 + 0.58 * hash(i, 3)];
    }));
    const slopes = [], flows = [];
    contours(rows).forEach((face, i) => {
      const x = i % 56, y = Math.floor(i / 56), stream = x % 7 === 0 && y >= 1 + 5 * hash(x, 91);
      (stream || y >= 9 ? flows : slopes).push(face);
    });
    facets(kit, slopes, ash, { smooth: true, paint: (c, p, n, i) => c.lerp(ember, 0.49 * smoothstep(p.getY(i), 32, 38)) });
    facets(kit, flows, mix(P.orange, P.yellow, 0.18), { glow: 1.63, paint: shadeUp(8, 37, 0.59) });
    return kit.add(new THREE.CircleGeometry(5.6, 24).rotateX(-Math.PI / 2), HOT, { at: [0, 35.1, 0], glow: 2.2 }).done();
  },
  lander() {
    const kit = new Kit(), gold = mix(P.yellow, P.orange, 0.27), alloy = PALE.clone().lerp(STEEL, 0.34);
    const drum = (rows, n, color, opt = {}) => facets(kit, contours(rows.map(([r, h, f]) => r === 0 ? [[0, h, 0, f]] :
      band(n, a => [Math.cos(a) * r, h, Math.sin(a) * r, f]))), color, opt);
    // Insulated descent stage with a recessed engine bell.
    drum([[0, 1.25, 0.39], [1.5, 1.25, 0.6], [1.72, 1.45, 1], [1.72, 2.35, 0.86], [1.55, 2.52, 1.18], [0, 2.52, 1]], 8, gold, {
      paint: (c, p, n, i) => c.multiplyScalar(0.67 + 0.59 * hash(i, 87)) });
    drum([[0.71, 0.55], [0.68, 0.65], [0.34, 1.12], [0.43, 1.31]], 10, STEEL);
    drum([[1.51, 2.51], [1.51, 2.64], [1.15, 2.65]], 8, INK);
    drum([[1.15, 2.62], [1.32, 3.09], [1.26, 3.86], [0.87, 4.53], [0.62, 4.69], [0, 4.69]], 8, alloy, { paint: shadeUp(2.62, 3.61) });
    const glass = mix(P.cyan, P.blue, 0.62).lerp(INK, 0.43);
    for (let i = 0; i < 4; i++) {
      const a = (i + 0.5) * TAU / 4, u = Math.cos(a), v = Math.sin(a);
      const pt = (r, y, w = 0) => [r * u - w * v, y, r * v + w * u], foot = pt(2.75, 0.14);
      spar(kit, pt(1.45, 2.32), foot, 0.111, 0.062, gold, 5);
      for (const s of [-1, 1]) spar(kit, pt(1.25, 1.67, s * 0.83), pt(2.39, 0.74), 0.046, 0.051, STEEL, 4);
      kit.add(cyl(0.28, 0.44, 0.16, 8), gold, { at: pt(2.75, 0.08) });
      kit.add(new THREE.BoxGeometry(0.56, 0.66, 0.28), INK, { at: pt(1.58, 1.93), rot: [0, Math.PI / 2 - a, 0] });
      const rot = [0, -i * Math.PI / 2, 0];
      kit.add(box(0.95, 0.64, 0.24, 0.09), INK, { at: [Math.sin(rot[1]) * 1.24, 3.58, Math.cos(rot[1]) * 1.24], rot });
      for (const s of [-1, 1]) kit.add(new THREE.BoxGeometry(0.345, 0.35, 0.08), glass, {
        at: [Math.sin(rot[1]) * 1.36 + s * Math.cos(rot[1]) * 0.202, 3.62, Math.cos(rot[1]) * 1.36 - s * Math.sin(rot[1]) * 0.202],
        rot, glow: 0.41, paint: (c, p, n, j) => c.lerp(PALE, p.getY(j) > 3.62 ? 0.35 : 0) });
    }
    for (const x of [-0.24, 0.24]) spar(kit, [x, 2.61, 1.64], [x, 0.55, 2.23], 0.043, 0.043, STEEL, 4);
    for (let i = 0; i < 6; i++) spar(kit, [-0.24, 2.51 - i * 0.36, 1.67 + i * 0.103], [0.24, 2.51 - i * 0.36, 1.67 + i * 0.103], 0.033, 0.033, PALE, 4);
    spar(kit, [0.57, 4.53, 0], [0.57, 5.75, 0], 0.046, 0.027, INK);
    spar(kit, [-0.45, 4.54, 0], [-0.74, 5.06, 0], 0.08, 0.062, STEEL);
    const dish = lathe([[0.08, -0.15], [0.47, 0.13], [0.49, 0.17], [0.24, 0.039], [0.043, 0.02]], 10);
    return kit.add(dish, alloy, { at: [-0.78, 5.13, 0], rot: [0.44, 0, 0.75] })
      .add(new THREE.OctahedronGeometry(0.12), hex(P.red), { at: [0.57, 5.75, 0], glow: 2 }).done();
  },
  dome() {
    const kit = new Kit(), shell = PALE.clone().lerp(STEEL, 0.22), glass = hex(P.blue).lerp(INK, 0.76), stripe = hex(P.accent);
    const ringAt = (h, r, f) => band(24, a => [Math.cos(a) * r, h, Math.sin(a) * r, f]);
    const roof = [[1.98, 3.5], [2.19, 3.39], [2.73, 2.94], [3.29, 2.29], [3.68, 1.55], [3.91, 0.82]];
    const panels = [[], []], rows = roof.map(([h, r]) => ringAt(h, r, 0.98));
    rows.push([[0, 4, 0]]);
    contours(rows).forEach((face, i) => panels[(i >> 1) % 2].push(face));
    panels.forEach((faces, i) => facets(kit, faces, i ? shell : shell.clone().lerp(STEEL, 0.19), { smooth: true }));
    for (let i = 0; i < 12; i++) {
      const a = i * TAU / 12, at = (h, r) => [Math.cos(a) * r, h, Math.sin(a) * r];
      const spine = roof.map(([h, r]) => new THREE.Vector3(...at(h, r)));
      kit.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(spine), 6, 0.054, 4), STEEL);
      kit.add(box(1.17, 0.56, 0.16, 0.073), i % 4 ? HOT : stripe, {
        at: at(1.56, 3.74), rot: [0, Math.PI / 2 - a, 0], glow: i % 4 ? 1.03 : 0.53, paint: shadeUp(1.24, 1.87, 0.59) });
      spar(kit, at(1.12, 3.9), at(2.02, 3.56), 0.054, 0.06, STEEL, 4);
    }
    facets(kit, contours([ringAt(-0.1, 4.12, 0.52), ringAt(0.96, 3.94, 1), ringAt(1.14, 3.82, 0.74)]), shell);
    facets(kit, contours([ringAt(1.14, 3.82), ringAt(1.94, 3.69), ringAt(1.98, 3.5)]), glass);
    kit.add(cyl(0.87, 0.98, 0.19, 16), STEEL, { at: [0, 3.92, 0] });
    kit.add(new THREE.CylinderGeometry(4.1, 4.14, 0.17, 24, 1, true), stripe, { at: [0, 0.29, 0], glow: 1.49 });
    const rot = [0, 0, -Math.PI / 2];
    kit.add(cyl(1.05, 1.05, 4.2, 12), STEEL, { at: [5.7, 0.91, 0], rot, paint: shadeUp(0.04, 1.94) });
    for (let i = 0; i < 5; i++) kit.add(new THREE.CylinderGeometry(1.124, 1.124, 0.17, 12, 1, true), shell, { at: [4.03 + i * 0.91, 0.91, 0], rot });
    return kit.add(cyl(0.82, 0.82, 0.11, 10), INK, { at: [7.83, 0.91, 0], rot })
      .add(new THREE.BoxGeometry(0.055, 0.24, 0.83), stripe, { at: [7.89, 1.13, 0], glow: 1.22 }).done();
  },
  plank() {
    const kit = new Kit();
    for (let i = 0; i < 3; i++) {
      const z = (i - 1) * 2.8, color = PLANK.clone().lerp(INK, 0.08 + i * 0.1);
      kit.add(box(0.52, 0.11, 2.75, 0.026), color, { at: [0, 0, z], paint: (c, p, n, v) =>
        c.multiplyScalar(0.81 + 0.23 * n.getY(v) + 0.14 * Math.sin(p.getX(v) * 40 + i)) });
      const grain = [];
      for (let j = 0; j < 4; j++) {
        const x = j * 0.11 - 0.18;
        grain.push([[x, 0.057, z - 1.26], [x + 0.02, 0.057, z + 1.04], [x + 0.038, 0.057, z - 1.26]]);
      }
      facets(kit, grain, color.clone().lerp(INK, 0.31));
      for (const s of [-1, 1]) kit.add(new THREE.CircleGeometry(0.047, 6).rotateX(-Math.PI / 2), INK, { at: [0, 0.06, z + s * 1.18] });
    }
    return kit.done();
  },
  trestle() {
    const kit = new Kit(), w = 4.1, wood = PLANK.clone().lerp(INK, 0.21), dark = PLANK.clone().lerp(INK, 0.47);
    kit.add(box(0.3, 0.34, w * 2 + 0.6, 0.04), wood, { at: [0, -0.15, 0] });
    for (const z of [-w, 0, w]) {
      kit.add(box(0.26, 13, 0.26, 0.03), wood, { at: [0, -6.5, z], paint: shadeUp(-11, -0.45, 0.65) });
      kit.add(new THREE.BoxGeometry(0.33, 0.41, 0.32), STEEL.clone().lerp(INK, 0.63), { at: [0, -0.52, z] });
    }
    for (let i = 0; i < 3; i++) {
      const y = -3.62 - i * 3.4;
      kit.add(box(0.2, 0.22, w * 2, 0.03), dark, { at: [0.12, y, 0] });
      for (const s of [-1, 1]) {
        kit.add(box(0.14, 5.24, 0.2, 0.03), wood, { at: [0.16, y + 1.7, s * w / 2], rot: [s * 0.88, 0, 0] });
        kit.add(new THREE.BoxGeometry(0.14, 5.24, 0.2), dark, { at: [-0.17, y + 1.7, s * w / 2], rot: [-s * 0.88, 0, 0] });
        kit.add(new THREE.BoxGeometry(0.42, 0.25, 0.31), INK, { at: [0, y, s * w] });
      }
    }
    return kit.done();
  },
  flag(color) {
    const kit = new Kit(), cloth = [], stripe = [];
    spar(kit, [0, -0.05, 0], [0, 1.65, 0], 0.04, 0.03, PALE, 5, { paint: shadeUp(0, 1.3) }, false);
    const point = (t, s) => [-0.023 - 0.95 * t, 1.36 + s * 0.246 - 0.08 * t * t + 0.046 * Math.sin(t * 5.6), 0.079 * Math.sin(t * 7.1), 1 - 0.24 * Math.sin(t * 7)];
    for (let i = 0; i < 7; i++) for (const s of [-1, 1]) {
      const a = i / 7, b = (i + 1) / 7;
      (i === 1 ? stripe : cloth).push([point(a, 0), point(a, s), point(b, s), point(i === 6 ? 0.875 : b, 0)]);
    }
    const opt = { limb: 0.5, glow: 0.16 };
    facets(kit, cloth, color, opt, true);
    return facets(kit, stripe, color.clone().lerp(PALE, 0.55), opt, true).done();
  },
  arch(color) {                                                      // the blow-up arch over a fuel gate
    const kit = new Kit(), pts = [[6.2, -0.5], [6.4, 3.6], [4.6, 6.2], [0, 6.9], [-4.6, 6.2], [-6.4, 3.6], [-6.2, -0.5]].map(([z, y]) => new THREE.Vector3(0, y, z - 1.3));
    const curve = new THREE.CatmullRomCurve3(pts), tube = new THREE.TubeGeometry(curve, 56, 0.72, 14);
    kit.add(tube, color, { glow: 0.14, paint: (c, p, n, i) => {
      const j = Math.floor(i / (14 * 6)), seam = j % 4 === 0;
      if (Math.floor(j / 4) % 2) c.copy(PALE);
      return c.multiplyScalar((seam ? 0.86 : 1) * (0.49 + 0.51 * smoothstep(p.getY(i), 0, 1.8)));
    } });
    for (const z of [-7.4, 4.8]) {
      kit.add(box(1.5, 0.6, 1.5, 0.13), INK, { at: [0, 0.1, z] });
      kit.add(box(1.54, 0.11, 1.54, 0.034), color, { at: [0, 0.27, z], glow: 0.35 });
    }
    for (let i = 0; i < 15; i++) {
      const q = curve.getPointAt((i + 0.5) / 15);
      kit.add(cyl(0.196, 0.21, 0.12, 10).rotateZ(Math.PI / 2), INK, { at: [-0.716, q.y, q.z] });
      kit.add(ball(0.156, 8, 4), HOT, { at: [-0.79, q.y, q.z], scale: [0.68, 1, 1], glow: 2 });
    }
    return kit.done();
  },
  person() { return personModel(); },
  tuft(color) {
    const kit = new Kit(), faces = [];
    for (let i = 0; i < 6; i++) {
      const a = i * 2.4, u = Math.cos(a), v = Math.sin(a), h = 0.78 - 0.064 * i + hash(i, 4) * 0.09;
      const pt = (t, w, f) => {
        const r = i * 0.031 + (0.12 + 0.041 * i) * t * t;
        return [u * r - v * w + t * t * 0.117, t * h, v * r + u * w, f];
      };
      const a0 = pt(0, -0.047, 0.29), b0 = pt(0, 0.047, 0.29), tip = pt(1, 0, 1.35);
      if (i % 2) faces.push([a0, b0, tip]);
      else {
        const c = pt(0.61, 0.032, 1), d = pt(0.61, -0.032, 1);
        faces.push([a0, b0, c, d], [d, c, tip]);
      }
    }
    return facets(kit, faces, color, { limb: 0.24, glow: 0.12, paint: (c, p, n, i) => {
      n.setXYZ(i, 0, 1, 0);
      return c.lerp(HOT, 0.18 * smoothstep(p.getY(i), 0.29, 0.79));
    } }, true).done();
  },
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
const personModel = () => {
  const kit = new Kit(), limb = -0.4, shirt = { limb, tint: 1 }, skin = hex(P.orange).lerp(PALE, 0.34).lerp(BARK, 0.29);
  const jeans = mix(P.blue, P.muted, 0.44).lerp(INK, 0.72);
  const oval = (y, w, d, k = 1, z = 0) => band(8, a => [w * Math.cos(a), y, z + d * Math.sin(a), k]);
  for (const s of [-1, 1]) {
    const knee = [s * 0.144, 0.46, 0.06], ankle = [s * 0.175, 0.07, -0.02];
    spar(kit, [s * 0.09, 0.85, 0], knee, 0.119, 0.094, jeans, 5, { limb, paint: shadeUp(0.44, 0.67) });
    spar(kit, knee, ankle, 0.1, 0.069, jeans, 5, { limb }, false);
    kit.add(new THREE.BoxGeometry(0.153, 0.112, 0.275), INK, { at: [s * 0.178, 0.056, 0.035], rot: [0, s * 0.21, 0], limb,
      paint: (c, p, n, i) => p.getY(i) < 0.04 ? c.lerp(PALE, 0.66) : c });
    const shoulder = [s * 0.184, 1.25, 0], elbow = [s * 0.375, s > 0 ? 1.46 : 1.36, 0.09];
    const fist = [s * (s > 0 ? 0.38 : 0.31), s > 0 ? 1.74 : 1.62, 0.175];
    const cuff = shoulder.map((x, i) => lerp(x, elbow[i], 0.71));
    spar(kit, shoulder, cuff, 0.105, 0.084, WHITE, 5, shirt, false);
    spar(kit, cuff, elbow, 0.073, 0.062, skin, 4, { limb });
    spar(kit, elbow, fist, 0.066, 0.046, skin, 4, { limb }, false);
    kit.add(new THREE.IcosahedronGeometry(0.078, 0), skin, { at: fist, scale: [0.89, 1.14, 1], limb });
  }
  facets(kit, contours([oval(0.735, 0.217, 0.152, 0.49), oval(0.93, 0.185, 0.134, 0.81),
    oval(1.24, 0.253, 0.159), oval(1.335, 0.123, 0.096, 0.76)]), WHITE, shirt);
  spar(kit, [0, 1.3, 0], [0, 1.47, 0.01], 0.094, 0.086, skin, 5, { limb });
  facets(kit, contours([oval(1.382, 0.083, 0.093, 0.72, 0.04), oval(1.48, 0.143, 0.145, 1, 0.018), oval(1.578, 0.136, 0.141, 0.77)]), skin, { limb });
  facets(kit, contours([oval(1.561, 0.162, 0.164, 0.52), oval(1.645, 0.134, 0.143), [[0, 1.69, -0.01]]]), WHITE, shirt);
  kit.add(new THREE.BoxGeometry(0.265, 0.029, 0.132), INK, { at: [0, 1.57, 0.145], limb })
    .add(new THREE.BoxGeometry(0.234, 0.05, 0.051), INK.clone().lerp(hex(P.blue), 0.11), { at: [0, 1.508, 0.128], limb });
  return kit.done();
};
const fanModel = () => {
  const kit = new Kit(), limb = -0.5, skin = hex(P.orange).lerp(PALE, 0.36).lerp(BARK, 0.34);
  // The stands always face the track. Only the front of the limbs shows.
  const row = (y, w, d) => [[w, y, 0], [0, y, d], [-w, y, 0], [0, y, -d]];
  facets(kit, contours([row(0.52, 0.188, 0.143), row(1.107, 0.283, 0.171), [[0, 1.24, 0]]]), WHITE, { limb, tint: 1, paint: shadeUp(0.5, 1.07) });
  kit.add(new THREE.OctahedronGeometry(0.198), skin, { at: [0, 1.355, 0], scale: [0.84, 1.16, 0.89], limb,
    paint: (c, p, n, i) => p.getY(i) > 1.4 ? c.copy(INK) : c });
  for (const s of [-1, 1]) {
    const x = s * 0.12;
    facets(kit, [[[x - 0.068, 0, 0], [x + 0.068, 0, 0], [x * 0.65 + 0.09, 0.61, 0], [x * 0.65 - 0.09, 0.61, 0]]], INK, { limb });
    const sleeve = (x, h, z, w) => [[s * x - w, h, z], [s * x, h, z + w], [s * x + w, h, z]];
    const shoulder = sleeve(0.197, 1.03, 0, 0.105), elbow = sleeve(0.36, 1.29, 0.017, 0.075);
    const hand = sleeve(0.335 + s * 0.053, 1.59 + s * 0.055, 0.095, 0.054);
    const arm = (a, b) => [[a[0], a[1], b[1], b[0]], [a[1], a[2], b[2], b[1]]];
    facets(kit, arm(shoulder, elbow), WHITE, { limb, tint: 1 });
    facets(kit, arm(elbow, hand), skin, { limb });
  }
  return kit.done();
};
