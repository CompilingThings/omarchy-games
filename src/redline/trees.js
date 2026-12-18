// Pixel rectangles including gutters. Local UVs run from the stem towards the tip.
const leafTexture = () => {
  if (leafTexture.map) return leafTexture.map;
  const size = 1024;
  const layer = () => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    return canvas.getContext('2d');
  };
  const paint = layer(), mask = layer();
  // Independent streams let us adjust one cell without reshuffling its neighbours.
  const seeds = {oak: 781, oakB: 4816, birch: 8256, bush: 13822, pine: 17659, pineB: 30536,
    palm: 43413, grass: 43853, bark: 44483, white: 106505, rings: 150409, rock: 189565};
  let seed;
  const rnd = (a = 0, b = 1) => lerp(a, b, hash(++seed, 31));
  const shades = Array.from({length: 256}, (_, i) => 'rgb(' + i + ' ' + i + ' ' + i + ')');
  const grey = v => shades[clamp(Math.round(v), 0, 255)];
  paint.fillStyle = grey(200);
  mask.fillStyle = grey(0);
  paint.fillRect(0, 0, size, size);
  mask.fillRect(0, 0, size, size);
  mask.fillStyle = mask.strokeStyle = grey(255);

  function cell(key, draw, solid = false) {
    const [x, y, w, h] = leafTexture.cells[key];
    seed = seeds[key];
    for (const c of [paint, mask]) {
      c.save();
      c.translate(x, y + h);
      c.scale(1, -1);
      c.beginPath();
      const pad = c === mask ? 4 : 0;
      c.rect(pad, pad, w - 2 * pad, h - 2 * pad);
      c.clip();
    }
    if (solid) mask.fillRect(0, 0, w, h);
    draw(w, h);
    paint.restore();
    mask.restore();
  }

  function stroke(path, width, tone, shape = true) {
    if (shape) {
      mask.lineWidth = width;
      mask.stroke(path);
    }
    paint.lineWidth = width + (shape ? 1.6 : 0);
    paint.strokeStyle = grey(tone);
    paint.stroke(path);
  }
  function line(x, y, u, v, width, tone, shape) {
    const p = new Path2D();
    p.moveTo(x, y);
    p.lineTo(u, v);
    stroke(p, width, tone, shape);
  }

  // Draw two differently lit halves around a bent midrib.
  function leaf(x, y, a, len, breadth, tone, pointed) {
    const dx = Math.cos(a), dy = Math.sin(a), bend = rnd(-0.26, 0.26) * breadth;
    const at = (t, s) => [x + dx * len * t - dy * s, y + dy * len * t + dx * s];
    const mid = at(0.5, bend), tip = at(1, 0);
    for (const side of [-1, 1]) {
      const p = new Path2D(), r = side * breadth;
      p.moveTo(x, y);
      p.bezierCurveTo(...at(0.18, r * 1.15), ...at(pointed ? 0.43 : 0.85, r), ...tip);
      p.quadraticCurveTo(...mid, x, y);
      mask.fill(p);
      paint.fillStyle = paint.strokeStyle = grey(tone + side * 13);
      paint.lineWidth = 1.5;
      paint.stroke(p);
      paint.fill(p);
    }
    const vein = new Path2D();
    vein.moveTo(x, y);
    vein.quadraticCurveTo(...mid, ...tip);
    stroke(vein, 0.85, tone + 29, false);
  }

  function spray(w, h, count, len, kind) {
    const cx = w * rnd(0.43, 0.57);
    // Uneven rosettes on a branching scaffold, leaving windows between shoots.
    const shoots = [];
    for (let i = 0; i < count; i++) {
      const a = 2.4 * i + kind * 2, r = Math.sqrt((i + 1) / count);
      const lobe = 0.94 + (kind === 0 ? 0.1 : 0.19) * Math.cos(3 * a + kind);
      const x = w * (0.5 + 0.4 * r * Math.cos(a) * lobe);
      const y = h * (0.51 + 0.395 * r * Math.sin(a) * lobe);
      const bx = lerp(cx, x, 0.48) + rnd(-13, 13), by = y * 0.46;
      const stem = new Path2D();
      stem.moveTo(lerp(cx, bx, 0.63), Math.max(23, by * 0.91));
      stem.quadraticCurveTo(bx, by, x, y);
      stroke(stem, rnd(1.2, 2.7), 129);
      shoots.push([x, y, Math.atan2(y - by, x - bx), rnd(-24, 15)]);
    }
    for (const [x, y, angle, light] of shoots) {
      const n = Math.round(rnd(10, 19));
      for (let j = 0; j < n; j++) {
        const d = Math.sqrt(rnd()) * len * 1.75, a = j * 2.4;
        const u = x + Math.cos(a) * d, v = y + Math.sin(a) * d;
        const l = len * rnd(0.65, 1.32);
        const dir = angle + rnd(-1.8, 1.8);
        const margin = Math.min(u, w - u, v, h - v) - 6;
        if (margin < l * 0.65) continue;
        line(x, y, u, v, 1.1, 150);
        leaf(u, v, dir, Math.min(l, margin), l * rnd(0.24, 0.54),
          163 + 44 * y / h + light + rnd(-42, 51), kind === 3);
      }
    }
  }
  cell('oak', (w, h) => spray(w, h, 44, 16.7, 0));
  cell('oakB', (w, h) => spray(w, h, 37, 19, 1));
  // Birch shoots hang from an arched fork. Their tips trail beyond the dense core.
  cell('birch', (w, h) => {
    for (let i = 0; i < 19; i++) {
      const s = (i / 18 - 0.5) * 2;
      const x = w / 2 + s * (w * 0.5 - 36);
      const length = (h - 39) * (1 - 0.49 * s * s) * rnd(0.65, 1.01);
      const shade = rnd(154, 211);
      let u = w / 2, v = 10;
      for (let j = 1; j <= 16; j++) {
        const t = j / 16, a = Math.min(1, t * 2.14);
        const px = lerp(w / 2, x, Math.sin(a * 1.57)) + rnd(-7, 7);
        const py = t * length + 10;
        line(u, v, px, py, 2.3 - t, 135);
        for (const side of [-1, 1]) {
          const cx = px + side * rnd(2, 12), cy = py + rnd(-6, 4);
          line(px, py, cx, cy, 1.1, 153);
          const len = rnd(10, 17);
          leaf(cx, cy, 1.57 - side * rnd(0.26, 1.28), len, len * rnd(0.34, 0.54),
            shade + rnd(-34, 38) + t * 26, true);
        }
        u = px;
        v = py;
      }
    }
  });
  cell('bush', (w, h) => spray(w, h, 39, 14.5, 3));

  function pine(w, h) {
    const cx = w / 2;
    function tuft(x, y, u, v, tone) {
      line(x, y, u, v, 4, tone - 35);
      const a = Math.atan2(v - y, u - x);
      for (let i = 0; i < 39; i++) {
        const t = i / 39, dir = a + (i % 2 ? 1 : -1) * rnd(0.2, 1.27);
        const l = rnd(8, 18) * (1.14 - t * 0.36), px = lerp(x, u, t), py = lerp(y, v, t);
        line(px, py, px + l * Math.cos(dir), py + l * Math.sin(dir), rnd(1, 2.6), tone + rnd(-34, 36));
      }
    }
    line(cx, 5, cx, h - 24, 7, 133);
    for (let i = 0; i < 16; i++) {
      const t = i / 16, s = i % 2 ? -1 : 1, y = 20 + t * (h - 112);
      const u = cx + s * (cx - 23) * (1 - t * t * 0.72) * rnd(0.61, 1);
      const v = y + rnd(43, 82), tone = rnd(144, 192) + 26 * t;
      line(cx, y, u, v, 4.5, 145);
      for (let j = 0; j < 4; j++) {
        const k = j / 5;
        const x = lerp(cx, u, k), b = lerp(y, v, k);
        tuft(x, b, x + s * rnd(6, 25), Math.min(h - 22, b + rnd(23, 52)), tone + rnd(-16, 30));
      }
      tuft(lerp(cx, u, 0.56), lerp(y, v, 0.56), u, v, tone + 25);
    }
    tuft(cx, h - 99, cx + rnd(-10, 10), h - 21, 218);
  }
  cell('pine', pine);
  cell('pineB', pine);

  function blade(x, y, u, v, bow, width, tone) {
    const p = new Path2D(), mid = (x + u) / 2, high = (y + v) / 2 + bow;
    p.moveTo(x - width * 0.45, y);
    p.quadraticCurveTo(mid - width, high + Math.sign(u - x) * width, u, v);
    p.quadraticCurveTo(mid + width, high - Math.sign(u - x) * width, x + width * 0.45, y);
    p.closePath();
    mask.fill(p);
    paint.fillStyle = paint.strokeStyle = grey(tone);
    paint.lineWidth = 1.4;
    paint.fill(p);
    paint.stroke(p);
    const rib = new Path2D();
    rib.moveTo(x, y);
    rib.quadraticCurveTo(mid, high, u, v);
    stroke(rib, 0.85, tone + 33, false);
  }
  cell('palm', (w, h) => {
    const c = w / 2;
    line(c, 4, c, h - 12, 6, 199);
    for (const s of [-1, 1]) for (let i = 0; i < 44; i++) {
      const t = i / 44, y = 34 + t * (h - 95);
      const len = Math.pow(Math.sin(Math.PI * (0.1 + t * 0.9)), 0.78) * rnd(72, 94);
      blade(c, y, c + s * len, Math.min(h - 9, y + rnd(36, 73) * (1 - 0.28 * t)), rnd(22, 49), rnd(3.8, 6.1), rnd(155, 236));
    }
    line(c, 5, c, h - 12, 2, 253);
  });
  cell('grass', (w, h) => {
    for (let i = 0; i < 105; i++) {
      const root = lerp(30, w - 30, (i % 9) / 8);
      const x = root + rnd(-9, 9), u = clamp(x + rnd(-67, 67), 6, w - 6);
      const y = rnd(0.36, 0.96) * (h - 8) * (1 - 0.38 * Math.abs(2 * x / w - 1));
      blade(x, 4, u, y, rnd(8, 46), rnd(1.1, 3.6), rnd(133, 242));
    }
  });

  // Layer coarse mineral patches, fibres and fine grain, then cut fissures into them.
  function surface(type) {
    cell(type, (w, h) => {
      const rock = type === 'rock', bark = type === 'bark', white = type === 'white';
      const data = paint.createImageData(w, h);
      function noise(x, y) {
        const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j;
        return lerp(lerp(hash(i, j), hash(i + 1, j), u), lerp(hash(i, j + 1), hash(i + 1, j + 1), u), v) - 0.5;
      }
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const k = 4 * (x + y * w);
        const a = (x + 13 * noise(x / 39, y / 49)) * (bark ? 3 : 1);
        const b = (y + 9 * noise(x / 29, y / 45)) * (rock ? 1 : bark ? 0.5 : 4);
        const value = (white ? 240 : 205) + 73 * noise(a / 35, b / 42) +
          58 * noise(a / 10, b / 12) + 42 * noise(a / 4, b / 5) + rnd(-23, 23);
        data.data[k] = data.data[k + 1] = data.data[k + 2] = value;
        data.data[k + 3] = 255;
      }
      const [x0, y0] = leafTexture.cells[type];
      paint.putImageData(data, x0, y0);
      for (let i = 0; i < (rock ? 43 : 126); i++) {
        let x = rnd(0, w), y = rnd(0, h);
        const p = new Path2D(), angle = rnd(-2, 2), width = rnd(0.55, bark ? 4 : 2.2);
        p.moveTo(x, y);
        if (bark || rock) {
          for (let j = 0; j < 12; j++) {
            x += bark ? rnd(-2, 2) : Math.sin(angle) * 8 + rnd(-5, 5);
            y += bark ? rnd(3, 9) : Math.cos(angle) * 8 + rnd(-6, 6);
            p.lineTo(x, y);
          }
        } else {
          const l = white ? rnd(4, 36) : 39;
          p.lineTo(x + l, y + rnd(-3, 3));
        }
        paint.save();
        paint.translate(1, 1.4);
        stroke(p, width + 1, 252, false);
        paint.restore();
        stroke(p, width, rnd(68, 167), false);
      }
      if (rock) for (let i = 0; i < 7000; i++) {
        const x = rnd(0, w), y = rnd(0, h);
        line(x, y, x + rnd(0.53, 2.8), y + rnd(-1, 1), rnd(0.4, 1.6), rnd(92, 252), false);
      }
      if (type === 'rings') for (let y = 0; y < h; y += 5.6) {
        for (let x = -8; x < w; x += 4) {
          const b = y + Math.sin(x * 0.1 + y) * 0.87;
          line(x, b, x + 5, b + 0.3, 1.6, 151, false);
          line(x, b + 1.4, x + 5, b + 1.7, 1, 239, false);
        }
      }
      if (white) for (let i = 0; i < 23; i++) {
        const x = rnd(0, w), y = rnd(0, h);
        for (let j = 0; j < 8; j++) line(x + rnd(-9, 0), y + rnd(-2.8, 2.8), x + rnd(1, 41), y, 1.4, rnd(16, 91), false);
      }
    }, true);
  }
  for (const key of ['bark', 'white', 'rings', 'rock']) surface(key);

  const rgb = paint.getImageData(0, 0, size, size).data;
  const alpha = mask.getImageData(0, 0, size, size).data;
  const pixels = new Uint8Array(rgb.length);
  for (let i = 0; i < rgb.length; i += 4) rgb[i + 3] = alpha[i];
  const stride = size * 4;
  for (let y = 0; y < size; y++)
    pixels.set(rgb.subarray(y * stride, (y + 1) * stride), (size - 1 - y) * stride);
  const map = new THREE.DataTexture(pixels, size, size, THREE.RGBAFormat);
  map.colorSpace = THREE.SRGBColorSpace;
  map.generateMipmaps = true;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.magFilter = THREE.LinearFilter;
  map.anisotropy = 4;
  map.needsUpdate = true;
  leafTexture.map = map;
  return map;
};
leafTexture.cells = {
  oak: [0, 0, 344, 336], oakB: [344, 0, 344, 336], birch: [688, 0, 336, 336],
  pine: [0, 336, 272, 384], pineB: [272, 336, 272, 384],
  bush: [544, 336, 280, 288], palm: [824, 336, 200, 496], grass: [0, 720, 352, 184],
  white: [0, 904, 352, 120], bark: [352, 720, 192, 304],
  rock: [544, 624, 280, 400], rings: [824, 832, 200, 192],
};

const TREES = (() => {
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const radial = (a, r = 1, y = 0) => V(r * Math.cos(a), y, r * Math.sin(a));
  const up = V(0, 1, 0), sunward = V(6, 15, 8).normalize();
  const wood = mix(P.orange, P.yellow, 0.56).lerp(P.foreground, DARK ? 0.2 : 0.49).multiplyScalar(DARK ? 0.47 : 0.72);
  const green = mix(P.green, P.cyan, 0.15).lerp(WHITE, DARK ? 0 : 0.047);
  const gold = mix(P.green, P.yellow, 0.19).lerp(WHITE, DARK ? 0 : 0.051);
  const spruce = mix(green, P.cyan, 0.43).multiplyScalar(0.79);
  const silver = mix(WHITE, P.yellow, 0.05).multiplyScalar(1.38);

  // Keep Kit's attribute lists but index during construction: a UV seam needs two vertices.
  class Plant extends Kit {
    constructor(seed) {
      super();
      this.seed = seed;
      this.uv = [];
      this.index = [];
    }
    rand(a = 0, b = 1) { return lerp(a, b, hash(++this.seed, 73)); }
    vertex(p, n, c, cell, u, v, sway = 0) {
      const [x, y, w, h] = leafTexture.cells[cell], border = sway ? 4 : 12;
      this.uv.push((x + border + u * (w - border * 2)) / 1024, 1 - (y + h - border - v * (h - border * 2)) / 1024);
      this.position.push(p.x, p.y, p.z);
      this.normal.push(n.x, n.y, n.z);
      this.color.push(c.r, c.g, c.b);
      this.mat.push(0, sway, 0);
      return this.uv.length / 2 - 1;
    }
    quad(a, b, c, d) { this.index.push(a, b, c, b, d, c); }
    done() {
      const g = new THREE.BufferGeometry();
      for (const [k, data] of Object.entries({position: this.position, normal: this.normal, color: this.color, uv: this.uv, aMat: this.mat}))
        g.setAttribute(k, new THREE.Float32BufferAttribute(data, k === 'uv' ? 2 : 3));
      return g.setIndex(this.index);
    }

    // Tapered, slightly fluted sections. Vary the birch bark scale between rings.
    limb(path, radii, sides, color = wood, cell = 'bark') {
      const phase = this.rand(0, TAU);
      const axis = path.at(-1).clone().sub(path[0]).normalize();
      const right = V(1, 0, 0).cross(axis);
      if (right.lengthSq() < 0.05) right.copy(up).cross(axis);
      right.normalize();
      const front = axis.clone().cross(right);
      let prev;
      for (let j = 0; j < path.length; j++) {
        const row = [], tip = !radii[j];
        const white = cell === 'white' && path.length > 3;
        const v = white ? [0, 0.6, 0, 1, 0.14, 1, 0.23][j] : j / (path.length - 1);
        for (let i = 0; i <= (tip ? 0 : sides); i++) {
          const a = phase + TAU * i / sides;
          const n = right.clone().multiplyScalar(Math.cos(a)).addScaledVector(front, Math.sin(a));
          const p = path[j].clone().addScaledVector(n, radii[j] * (1 + 0.1 * Math.sin(3 * a + j)));
          const c = color.clone().multiplyScalar((p.y < 0.12 ? 0.44 : 1) * (0.88 + 0.12 * Math.sin(a * 3)));
          const u = white ? 0.62 * i / sides + (j * 0.21) % 0.37 : i / sides;
          row.push(this.vertex(p, tip ? axis : n, c, cell, u, v));
        }
        if (prev) for (let i = 0; i < sides; i++) {
          if (tip) this.index.push(prev[i], prev[i + 1], row[0]);
          else this.quad(prev[i], prev[i + 1], row[i], row[i + 1]);
        }
        prev = row;
      }
    }
    roots(radius, color = wood, cell = 'bark') {
      for (let i = 0; i < 5; i++) {
        const a = TAU * i / 5 + this.rand(0, 0.6);
        this.limb([radial(a, radius * 0.6, radius * 0.68), radial(a, radius * this.rand(1.85, 3.45), -0.07)],
          [radius * 0.47, 0], 4, color, cell);
      }
    }

    // Shallow diagonal bends keep the outline soft where a spray turns away.
    spray(key, origin, axis, radius, center, local, hue, strength, roll) {
      const normal = axis.clone().normalize();
      const side = normal.clone().cross(up).normalize().applyAxisAngle(normal, roll);
      const vertical = side.clone().cross(normal);
      const tint = mix(hue, P.yellow, this.rand(0, 0.086));
      const start = this.uv.length / 2;
      for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        const p = origin.clone().addScaledVector(side, x * radius)
          .addScaledVector(vertical, y * radius * (key === 'birch' ? 1.32 : 1.02))
          .addScaledVector(normal, radius * x * y * this.rand(0.04, 0.18));
        if (key === 'birch' && y > 0) p.y -= radius * 0.23;
        const n = p.clone().sub(center).normalize().multiplyScalar(0.84);
        n.addScaledVector(p.clone().sub(local).normalize(), 0.62);
        n.y += 0.68;
        n.normalize();
        const warmth = clamp(n.dot(sunward) * 0.14 + n.y * 0.025, 0, 0.2);
        const inside = clamp(p.distanceTo(local) / radius * 0.62, 0.12, 1);
        const contact = key === 'bush' ? 0.35 + 0.71 * smoothstep(p.y, 0, 0.77) : 1;
        const light = strength * contact * (0.6 + 0.31 * inside + 0.13 * n.y + 0.09 * n.dot(sunward));
        const color = mix(tint, P.yellow, warmth).multiplyScalar(light);
        this.vertex(p, n, color, key, 0.5 + x * 0.5, 0.5 + y * 0.5, 0.02);
      }
      this.quad(start + 1, start + 2, start, start + 3);
    }

    // The spine droops under its own weight. Twist each branch so that the
    // neighbouring needle fans cross, even when seen from directly below.
    bough(key, base, end, span, fold, center, local, hue, strength) {
      const start = this.uv.length / 2;
      const flip = this.rand() < 0.5;
      const tint = mix(hue, P.yellow, this.rand(0, 0.094));
      for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) {
        const t = i * 0.5;
        const lateral = span.clone().multiplyScalar([0.63, 1.03, 0.81][i]);
        lateral.y = span.y * [-0.18, 0.51, 1][i];
        const p = base.clone().lerp(end, t).addScaledVector(lateral, 2 * j - 1);
        if (i === 1) p.add(fold);
        const n = p.clone().sub(center).normalize().multiplyScalar(0.6);
        n.addScaledVector(p.clone().sub(local).normalize(), 0.56);
        n.y += 0.57;
        n.normalize();
        const warmth = clamp(n.dot(sunward) * 0.13 + n.y * 0.04, 0, 0.24);
        const light = strength * (0.49 + 0.57 * t + 0.15 * n.y + 0.09 * n.dot(sunward));
        const c = mix(tint, P.yellow, warmth).multiplyScalar(light);
        this.vertex(p, n, c, key, flip ? 1 - j : j, t, 0.02);
      }
      for (let k = start; k < start + 4; k += 2) this.quad(k, k + 2, k + 1, k + 3);
    }
  }

  function broad(id, birch = false) {
    const g = new Plant(1000 * id + (birch ? 4000 : 0));
    const rnd = g.rand.bind(g), h = (birch ? [12.5, 10.7] : [11.2, 9.9, 12.2])[id];
    const width = (birch ? [2.3, 2.05] : [4.64, 4.68, 4.14])[id];
    const radius = birch ? 0.19 : 0.362, trunk = birch ? silver : wood;
    const bark = birch ? 'white' : 'bark', phase = rnd(0, TAU);
    const lean = radial(phase, rnd(0.44, 1.06));
    const point = t => lean.clone().multiplyScalar(t).add(radial(phase + 1.7, Math.sin(t * 10) * (birch ? 0.14 : 0.26), t * h));
    const center = point(0.61);
    g.limb([V(0, -0.1, 0), point(0.043), point(0.18), point(0.31), point(0.52), point(0.74), point(0.858)],
      [1.49, 1.03, 0.88, 0.71, 0.47, 0.19, 0].map(s => s * radius), 8, trunk, bark);
    g.roots(radius, trunk, bark);
    const clusters = [], twigs = [];
    for (let i = 0; i < 6; i++) {
      const a = phase + i * 2.4 + rnd(-0.27, 0.27), t = i / 6;
      const y = 0.207 + t * 0.391 + rnd(-0.048, 0.048);
      const branch = point(y), length = width * (0.697 - (birch ? 0.24 : 0.129) * t) * rnd(0.85, 1.1);
      const elbow = branch.clone().add(radial(a + rnd(-0.31, 0.31), length * 0.46, h * rnd(0.076, 0.147)));
      const tip = point(y + 0.213).add(radial(a + rnd(-0.22, 0.22), length));
      const fork = elbow.clone().add(radial(a + 1.1, length * 0.65, h * rnd(0.09, 0.19)));
      const r = radius * (0.54 - 0.28 * t);
      const wrist = elbow.clone().lerp(tip, 0.53).add(radial(a + 1.57, rnd(-0.24, 0.24), -0.15));
      g.limb([branch, elbow, wrist, tip], [r, r * 0.72, r * 0.41, 0], 4, trunk, bark);
      g.limb([elbow, fork], [r * 0.48, 0], 3, trunk, bark);
      clusters.push([tip, a], [fork, a + 0.85]);
      const spur = wrist.clone().lerp(fork, 0.54).add(radial(a - 1.2, length * 0.29, 0.55));
      twigs.push([wrist, spur, r * 0.29]);
    }
    clusters.push([point(0.838), phase + 2]);
    const key = () => birch ? 'birch' : rnd() > 0.5 ? 'oak' : 'oakB';
    const foliage = birch ? mix(green, gold, id ? 0.79 : 1) : mix(green, gold, [0.16, 0.58, 0.02][id]);
    for (let i = 0; i < 7; i++) {
      const a = phase + 2.4 * i, p = point(0.47 + i * 0.063);
      g.spray(key(), p.clone().add(radial(a, 0.54)), radial(a, 1, 0.21),
        birch ? 0.93 : 1.48, center, p, foliage, 0.69 + i * 0.062, birch ? rnd(2.62, 3.54) : rnd(-1, 1));
    }
    const sprays = birch ? 4 : 5;
    for (const [p, a] of clusters) {
      const light = (0.52 + 0.76 * p.y / h) * rnd(0.84, 1.16);
      for (let j = 0; j < sprays; j++) {
        const b = a + j * TAU / sprays + rnd(-0.53, 0.53);
        const crownTip = p.y > h * 0.82;
        const radius = (birch ? 0.77 : crownTip ? 1.09 : 1.15) * rnd(0.8, 1.22);
        const dy = j === 3 ? (crownTip ? 0.49 : 0.83) : rnd(-0.53, 0.64);
        const tilt = j === 3 ? rnd(0.38, 1.26) : rnd(-0.93, 1.1);
        const axis = radial(b, 1, birch ? 0.21 + tilt * 0.35 : tilt * 0.78);
        const origin = p.clone().add(radial(b, radius * rnd(0.31, 0.86), dy * radius));
        const roll = birch ? rnd(2.54, 3.74) : rnd(-1.45, 1.45);
        g.spray(key(), origin, axis, radius, center, p, foliage, light * rnd(0.84, 1.18), roll);
      }
    }
    for (const [base, tip, r] of twigs) g.limb([base, tip], [r, 0], 3, trunk, bark);
    if (!birch) for (let i = 0; i < 4; i++) {
      const a = phase + i * 1.57, cap = point(0.858);
      const p = cap.clone().add(radial(a, 0.87, rnd(0.13, 0.59)));
      g.spray(key(), p, radial(a, 1, 0.56), 1.04, center, cap, foliage, rnd(1.04, 1.32), rnd(-1.4, 1.4));
    }
    return g.done();
  }

  function pine(id) {
    const g = new Plant(7000 + id * 1300), rnd = g.rand.bind(g);
    const h = [13.6, 11.4, 14.7][id], w = [2.95, 2.38, 2.63][id];
    const foot = [0.25, 0.32, 0.22][id], phase = rnd(0, TAU);
    const point = t => radial(phase, t * t * 0.33, h * t);
    g.limb([point(-0.01), point(0.038), point(0.29), point(0.59), point(0.959)], [0.51, 0.31, 0.23, 0.15, 0], 7);
    g.roots(0.31);
    const hue = mix(spruce, green, [0.08, 0.43, 0.19][id]);
    let angle = phase;
    for (let tier = 0; tier < 13; tier++) {
      const t = tier / 13, y = lerp(foot, 0.985, t);
      const count = tier < 6 ? 7 : tier < 11 ? 6 : 5;
      const length = w * (1.04 - t * 0.68 - 0.15 * t ** 5) * rnd(0.86, 1.07);
      angle += rnd(0.22, 0.72);
      for (let i = 0; i < count; i++) {
        const a = angle + (i + rnd(-0.22, 0.22)) * TAU / count;
        const l = length * rnd(0.85, 1.17), base = point(y + rnd(-0.023, 0.023));
        const end = base.clone().add(radial(a, l, l * rnd(-0.61, -0.32) - 0.16 + 0.27 * t));
        const span = radial(a + 1.57, l * rnd(0.34, 0.48) + 0.19, (i % 2 ? 1 : -1) * rnd(0.64, 1.11) * (1 - 0.27 * t ** 3));
        const fold = radial(a + 1.57, rnd(-0.21, 0.21), rnd(-0.21, 0.22));
        const local = base.clone().add(radial(a, l * 0.16, -0.61));
        end.y = clamp(end.y, Math.abs(span.y) + 0.12, h - Math.abs(span.y));
        g.bough(rnd() < 0.5 ? 'pine' : 'pineB', base, end, span, fold, point(y - 0.032), local,
          hue, (0.74 + 0.47 * t) * rnd(0.78, 1.14));
      }
    }
    for (let i = 0; i < 4; i++) {
      const a = phase + i * 1.57, base = point(0.87);
      g.bough('pine', base, point(1 - i * 0.012).add(radial(a, rnd(0.04, 0.28))), radial(a + 1.57, 0.39),
        radial(a, 0.1, -0.06), point(0.85), base, hue, 1.12);
    }
    return g.done();
  }

  function palm(id) {
    const g = new Plant(13000 + id * 1024), rnd = g.rand.bind(g);
    const h = id ? 6.64 : 7.62, phase = id ? 1.5 : 4.33;
    const curve = t => radial(phase + 0.36 * t, (id ? 2.28 : 1.58) * Math.sin(t * 1.81), t * h)
      .add(radial(phase + 1.57, 0.29 * Math.sin(t * 3.5)));
    const head = curve(1);
    const trunk = mix(wood, P.yellow, 0.14);
    g.limb([-0.02, 0.055, 0.21, 0.4, 0.6, 0.8, 0.938, 1].map(curve),
      [0.436, 0.29, 0.235, 0.208, 0.19, 0.196, 0.232, 0.21], 9, trunk, 'rings');
    g.roots(0.27, trunk);
    for (let i = 0; i < 8; i++) {
      const base = head.clone().addScaledVector(up, -rnd(0.49, 0.72)), a = i * 2.4;
      g.limb([base, base.clone().add(radial(a, rnd(0.31, 0.53), rnd(0.34, 0.67)))],
        [0.17, 0], 4, mix(trunk, gold, 0.13), 'rings');
    }
    for (let i = 0; i < 15; i++) {
      const a = phase + i * 2.4 + rnd(-0.23, 0.23), level = i / 14;
      const reach = (1.89 + 1.48 * Math.sin(level * Math.PI)) * rnd(0.86, 1.13);
      const rise = lerp(-2.64, 2.37, level) + rnd(-0.41, 0.41);
      const arch = rnd(0.88, 1.34), twist = rnd(-0.26, 0.26);
      const hue = mix(green, gold, rnd(0.11, 0.98)).lerp(wood, i < 3 ? 0.47 : 0);
      const width = rnd(0.56, 0.73);
      // A curved midrib and two hanging vanes. Shorter edges trim the empty corners.
      function frond(t, side) {
        const b = a + twist * t, bank = twist * 1.6 + Math.sin(3 * t + i) * 0.23;
        const p = head.clone().add(radial(b, reach * t, rise * t + 4 * arch * t * (1 - t) - 0.19));
        if (side) p.add(radial(b + 1.57, side * width, width * (side * bank - 0.48)));
        const n = radial(b + 0.58 * side, 0.45 + t, 1.46 - 0.97 * t + 0.44 * level).normalize();
        const color = mix(hue, P.yellow, 0.19 * t).multiplyScalar((0.57 + 0.51 * level) * (0.53 + 0.73 * Math.sin(t * 2)));
        if (!side) color.multiplyScalar(1.09);
        return g.vertex(p, n, color, 'palm', (side + 1) / 2, t, 0.02);
      }
      const rib = Array.from({length: 6}, (_, j) => frond(j / 5, 0));
      for (const side of [-1, 1]) {
        const edge = [0.075, 0.36, 0.65, 0.93].map(t => frond(t, side));
        g.index.push(rib[0], edge[0], rib[1]);
        for (let j = 0; j < 3; j++) g.quad(rib[j + 1], edge[j], rib[j + 2], edge[j + 1]);
        g.index.push(rib[4], edge[3], rib[5]);
      }
    }
    return g.done();
  }

  function bush() {
    const g = new Plant(17000), rnd = g.rand.bind(g), center = V(0, 0.43, 0);
    for (let i = 0; i < 25; i++) {
      const t = i / 25, a = i * 2.4, r = Math.sqrt(1 - t);
      const base = radial(a, r * rnd(0.43, 0.74), 0.31 + t * rnd(0.52, 0.98));
      base.x += 0.37 * t;
      base.z *= 0.87;
      const axis = radial(a + 0.44 * Math.sin(i), 1, t * t * 1.45 + rnd(-0.4, 0.08));
      g.spray('bush', base, axis, rnd(0.38, 0.55), center, center,
        mix(green, spruce, 0.33), rnd(0.73, 1.19), rnd(-1.14, 1.14));
    }
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4, local = V(-0.76, 0.35, 0.27);
      const p = local.clone().add(radial(a, rnd(0.17, 0.36), rnd(-0.24, 0.19)));
      g.spray('bush', p, radial(a, 1, rnd(-0.21, 0.92)), rnd(0.36, 0.5), center, local,
        mix(gold, green, 0.7), rnd(0.74, 1.05), rnd(-1.11, 1.11));
    }
    return g.done();
  }

  function grass() {
    const g = new Plant(18393), rnd = g.rand.bind(g);
    for (let i = 0; i < 12; i++) {
      const a = i * 2.4, t = i / 12, r = Math.sqrt(t), b = a + rnd(-0.91, 0.91);
      const hue = mix(green, gold, rnd());
      const height = rnd(0.39, 0.51) * (1 - 0.34 * t);
      const k = g.uv.length / 2;
      for (const side of [-1, 1]) for (let j = 0; j < 2; j++) {
        const p = radial(a, r * (0.25 + 0.22 * j), j ? height : -0.036).add(radial(b + 1.57, side * (j ? 0.334 : 0.218)));
        const n = radial(a + side * 0.61, r, 1).normalize();
        g.vertex(p, n, mix(hue, P.yellow, 0.28 * j).multiplyScalar(j ? 1.32 : 0.17),
          'grass', (side + 1) / 2, j, 0.02);
      }
      g.quad(k, k + 2, k + 1, k + 3);
    }
    return g.done();
  }

  function rock(id) {
    const g = new Plant(20143 + id * 1000), rnd = g.rand.bind(g);
    const stone = mix(P.foreground, P.yellow, 0.17).lerp(P.blue, 0.06).lerp(WHITE, DARK ? 0 : 0.17).multiplyScalar(DARK ? 0.84 : 1.12);
    const moss = mix(green, gold, 0.31).multiplyScalar(0.58);
    function crag(base, rx, rz, h, sides) {
      const phase = rnd(0, TAU), slope = rnd(-0.34, 0.36), rows = [];
      const edges = Array.from({ length: sides }, (_, i) =>
        [phase + TAU / sides * (i + rnd(-0.22, 0.22)), rnd(0.84, 1.08)]);
      // Unwrap from the summit down to the foot in concentric rings.
      const uv = new Map();
      for (const [y, r, ring] of [[-0.14, 1.04, 0.5], [0.25, 1, 0.38], [0.74, 0.86, 0.23], [0.95, 0.49, 0.122]]) {
        const row = [];
        for (const [a, radius] of edges) {
          const p = radial(a + rnd(-0.12, 0.12), r * radius * rnd(0.87, 1.12));
          uv.set(p, [0.5 + ring * Math.cos(a + phase), 0.5 + ring * Math.sin(a + phase)]);
          p.y = y + rnd(-0.1, 0.1) + slope * y * p.z;
          p.x += y * 0.22;
          row.push(p.multiply(V(rx, h, rz)).add(base));
        }
        rows.push(row);
      }
      const top = base.clone().add(V(0.2 * rx, h, 0));
      uv.set(top, [0.5, 0.5]);
      function face(a, b, c) {
        const normal = b.clone().sub(a).cross(c.clone().sub(a)).normalize();
        const light = rnd(0.89, 1.08);
        for (const p of [a, b, c]) {
          const q = p.clone().sub(base).divide(V(rx, h, rz));
          const n = normal.clone().lerp(V(q.x, q.y - 0.42, q.z).normalize(), 0.29).normalize();
          const cover = smoothstep(q.y + q.z * 0.25 + q.x * 0.24 + n.y * 0.22, 0.72, 1.31);
          const color = mix(stone, moss, cover * 0.78).multiplyScalar(light * (0.41 + 0.65 * smoothstep(q.y, 0, 0.53)));
          g.index.push(g.vertex(p, n, color, 'rock', ...uv.get(p)));
        }
      }
      for (let i = 0; i < sides; i++) {
        const k = (i + 1) % sides;
        for (let j = 1; j < rows.length; j++) {
          const lo = rows[j - 1], hi = rows[j];
          face(lo[i], hi[i], lo[k]);
          face(lo[k], hi[i], hi[k]);
        }
        face(rows[3][i], top, rows[3][k]);
      }
    }
    const w = [1.19, 0.77, 0.93][id], h = [1.28, 1.39, 0.72][id];
    crag(V(0, 0, 0), w, w * 0.82, h, 10);
    crag(V(w * 0.54, 0, w * 0.63), w * 0.53, w * 0.46, h * 0.53, 7);
    crag(V(-w * 0.74, 0, w * 0.47), w * 0.29, w * 0.42, h * 0.31, 5);
    return g.done();
  }

  return {
    oak0: () => broad(0), oak1: () => broad(1), oak2: () => broad(2),
    birch0: () => broad(0, true), birch1: () => broad(1, true),
    pine0: () => pine(0), pine1: () => pine(1), pine2: () => pine(2),
    palm0: () => palm(0), palm1: () => palm(1), bush, grass,
    rock0: () => rock(0), rock1: () => rock(1), rock2: () => rock(2),
  };
})();
