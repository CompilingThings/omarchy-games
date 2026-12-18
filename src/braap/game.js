// THE GAME — Braap. Dirt bikes, seen from the side: x runs along the track, y is up, z comes towards you.
// ride.js holds the track and the riding, lands.js the places, this file the rules and the pictures.
// =============================================================================
const DARK = PALETTE.mode === 'dark', TAU = Math.PI * 2;
const { clamp, lerp, damp, smoothstep } = THREE.MathUtils;
const hex = color => new THREE.Color(color);
const mix = (a, b, t) => hex(a).lerp(hex(b), t);
const WHITE = hex('#ffffff'), BLACK = hex('#000000');
let _fxSeed = 7;                                                     // looks must not use up the round's own random numbers
const fxr = (a = 0, b = 1) => { _fxSeed = (_fxSeed * 16807) % 2147483647; return a + (b - a) * (_fxSeed / 2147483647); };
const hash = (a, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
const vn = (x, z) => { const i = Math.floor(x), j = Math.floor(z), f = x - i, g = z - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return lerp(lerp(hash(i, j), hash(i + 1, j), u), lerp(hash(i, j + 1), hash(i + 1, j + 1), u), v); };
const seeded = n => () => { n = (n + 0x6d2b79f5) >>> 0; let t = Math.imul(n ^ (n >>> 15), n | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

// @ride.js
// @kit.js
// @lands.js

// --- one material for all models ------------------------------------------------------
// aMat: own light, how far the wind (or a cheer, below 0) moves it, and how much of the copy's own colour it takes.
const shared = { uTime: { value: 0 }, uCheer: { value: 0.4 }, uRim: { value: hex('#000000') } };
const css = c => (c.isColor ? '#' + c.getHexString() : c);
// @tags.js
function modelMaterial(options = {}, tags = null) {
  // Only bikes and riders shine; everything else gets plain, much faster light.
  const material = options.roughness ? new THREE.MeshStandardMaterial({ vertexColors: true, ...options }) : new THREE.MeshLambertMaterial({ vertexColors: true, ...options });
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, shared); if (tags) Object.assign(shader.uniforms, { uTags: tags.map, uTagAt: tags.rect, uTagBack: tags.back });
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 aMat; varying vec3 vMat; uniform float uTime, uCheer;' + (tags ? ' varying vec3 vTagP, vTagN;' : ''))
      .replace('#include <color_vertex>', '#include <color_vertex>\n#ifdef USE_INSTANCING_COLOR\n vColor.xyz = mix(color, color * instanceColor, aMat.z);\n#endif')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vMat = aMat; ${tags ? 'vTagP = position; vTagN = objectNormal;' : ''}
        #ifdef USE_INSTANCING
          vec3 ip = instanceMatrix[3].xyz; float ph = ip.x * 0.7 + ip.z * 1.3;
          if (aMat.y < 0.0) transformed.y += -aMat.y * abs(sin(uTime * 6.5 + ph * 2.7)) * uCheer * step(0.35, fract(ph * 5.7) + uCheer * 0.4);
          else if (aMat.y > 0.4) transformed.z += sin(uTime * 10.0 + position.x * 6.0 + ph) * 0.2 * abs(position.x);
          else transformed.xz += aMat.y * position.y * vec2(sin(uTime * 1.7 + ph), cos(uTime * 1.3 + ph * 1.4)) * 0.35;
        #endif`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vMat; uniform vec3 uRim;' + (tags ? ' varying vec3 vTagP, vTagN; uniform sampler2D uTags; uniform vec4 uTagAt, uTagBack;' : ''))
      .replace('#include <color_fragment>', '#include <color_fragment>' + (!tags ? '' : `
        { vec3 n = normalize(vTagN); vec2 q = vec2(-1.0); float band = 0.0; if (abs(n.z) > 0.45 && abs(n.z) >= abs(n.x)) { q = (vTagP.xy - uTagAt.xy) / uTagAt.zw; band = n.z > 0.0 ? 2.0 : 1.0; } else if (n.x < -0.45) q = (vTagP.zy - uTagBack.xy) / uTagBack.zw;
          vec2 in2 = step(vec2(0.0), q) * step(q, vec2(1.0)); vec4 tag = textureGrad(uTags, vec2(q.x, (q.y + band) / 3.0), dFdx(vTagP.xy) / uTagAt.zw, dFdy(vTagP.xy) / uTagAt.zw / 3.0); diffuseColor.rgb = mix(diffuseColor.rgb, tag.rgb, tag.a * in2.x * in2.y * step(0.0, uTagBack.z + step(0.5, band))); }`))
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance += vColor.rgb * vMat.x * ${DARK ? '1.25' : '0.4'} + uRim * step(abs(vMat.y), 0.001) * pow(1.0 - saturate(dot(normalize(vViewPosition), normal)), 3.0);`);
  };
  material.customProgramCacheKey = () => 'braap-' + !!tags + JSON.stringify(Object.keys(options));
  return material;
}

// --- the ground -------------------------------------------------------------------------
let L = null, LK = 'mesa', WHEN = 0, spec = TRACKS[0], track = null;
const BACK = -5.2, FRONT = 3.1;                                      // the edges of the track itself
const of = v => (Array.isArray(v) ? v[WHEN] : v);
function hills(x, z, out) {
  if (z > 0) return -0.11 * out - 0.4 * vn(x * 0.2, z * 0.2);
  let h = L.rise * Math.max(0, out - 8) + L.hills * smoothstep(out, 7, 62) * (vn(x * 0.021 + 5, z * 0.026) * 1.3 - 0.45 + 0.35 * vn(x * 0.07, z * 0.08)) + 0.5 * smoothstep(out, 2, 8) * (vn(x * 0.16, z * 0.2) - 0.4) * (LK === 'stadium' ? 0 : 1);
  if (L.craters) for (const size of [13, 31]) { const i = Math.round(x / size), j = Math.round(z / size); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const cx = (i + a + hash(i + a, j + b + size) * 0.7 - 0.35) * size, cz = (j + b + hash(i + a + 9, j + b) * 0.7 - 0.35) * size, r = size * (0.16 + 0.24 * hash(i + a, j + b)), d = Math.hypot(x - cx, z - cz) / r; if (d < 1.5 && cz < -10 - r) h += r * 0.3 * (d < 1 ? d * d * 1.15 - 0.9 : 0.25 * (1 - smoothstep(d, 1, 1.5))); } }
  return h;
}
function groundAt(x, z) {
  const out = z < BACK ? BACK - z : z > FRONT ? z - FRONT : 0;
  if (out <= 0) return track.h(x);
  const k = smoothstep(out, 0, 3.4), far = smoothstep(out, 1, 14); let y = track.land(x + (vn(z * 0.16, 3) * 9 - 4.5) * far) + hills(x, z, out);
  if (L.sea && z < 0) y = lerp(y, LIQUID - 4, smoothstep(out, 20, 66));
  return k >= 1 ? y : lerp(track.h(x), y, k);
}
const CHUNK = 40, NEAR = [21, 15.5, 12, 9, 7, 5.6, 4.6, 3.9, 3.1, 2.2, 1.1, 0, -1.1, -2.2, -3.3, -4.4, -5.2, -5.9, -6.7, -7.8, -9.4, -11.5, -14.5], FARZ = [-13.4, -14.5, -19, -25, -32, -41, -52, -65, -80, -100, -125, -155, -195];
let chunks = new Map(), detail = null, groundMat = null;
function bakeDetail() {
  // One small tile of ground, used everywhere: which way it tilts (r, g), how high (b), and fine pebbles (a).
  const n = 256, h = new Float32Array(n * n), peb = new Float32Array(n * n), data = new Uint8Array(n * n * 4);
  const tile = (x, y, f, s) => { const X = x * f, Y = y * f, i = Math.floor(X), j = Math.floor(Y), a = X - i, b = Y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b), q = (p, r) => hash((p % f) + s * 17, (r % f) + s * 31); return lerp(lerp(q(i, j), q(i + 1, j), u), lerp(q(i, j + 1), q(i + 1, j + 1), u), v); };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let s = 0, a = 0.5; for (const f of [4, 8, 16, 32, 64]) { s += a * tile(x / n, y / n, f, f); a *= 0.56; } h[y * n + x] = s; peb[y * n + x] = tile(x / n, y / n, 64, 3) * 0.6 + tile(x / n, y / n, 128, 4) * 0.4; }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = y * n + x, g = (a, b) => h[((b + n) % n) * n + (a + n) % n] + 0.35 * peb[((b + n) % n) * n + (a + n) % n]; data.set([128 + 900 * (g(x - 1, y) - g(x + 1, y)), 128 + 900 * (g(x, y - 1) - g(x, y + 1)), h[i] * 255 / 1.1, peb[i] * 255].map(v => clamp(v, 0, 255)), i * 4); }
  const t = new THREE.DataTexture(data, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
const world = { uDetail: { value: null }, uRock: { value: hex('#000') }, uStrata: { value: hex('#000') }, uLiquid: { value: hex('#000') }, uGlow: { value: 0 }, uTime: shared.uTime };
function buildGround() {
  detail = world.uDetail.value = bakeDetail();
  groundMat = new THREE.MeshLambertMaterial({ vertexColors: true });
  groundMat.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, world);
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute float aTrack; varying float vTrack; varying vec3 vAt;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vAt = position; vTrack = aTrack;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vTrack; varying vec3 vAt; uniform sampler2D uDetail; uniform vec3 uRock, uStrata, uLiquid; uniform float uGlow, uTime; vec4 fineD, wideD; float cliff;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        fineD = texture2D(uDetail, vAt.xz * 0.21); wideD = texture2D(uDetail, vAt.xz * 0.037 + 0.3);
        vec3 up = normalize(cross(dFdx(vAt), dFdy(vAt))); cliff = smoothstep(0.5, 0.3, abs(up.y)) * (1.0 - vTrack * 0.6);
        // Ruts: the same ground pulled long along the track.
        vec4 rut = texture2D(uDetail, vec2(vAt.x * 0.018, vAt.z * 0.17)); float groove = vTrack * smoothstep(0.35, 0.65, rut.b);
        diffuseColor.rgb *= 0.66 + 0.4 * fineD.b + 0.5 * wideD.b; diffuseColor.rgb *= 1.0 - 0.3 * groove * smoothstep(0.3, 0.7, fineD.a);
        float band = 0.5 + 0.5 * sin(vAt.y * 2.1 + wideD.b * 5.0 + sin(vAt.y * 5.3) * 0.8);
        vec4 side = texture2D(uDetail, vec2((vAt.x + vAt.z) * 0.09, vAt.y * 0.05));
        diffuseColor.rgb = mix(diffuseColor.rgb, mix(uRock, uStrata, band * 0.6) * (0.55 + 0.75 * side.b) * mix(0.35, 1.0, smoothstep(-26.0, -2.0, vAt.y)), cliff);`)
      .replace('#include <normal_fragment_maps>', `
        vec2 tilt = (fineD.rg - 0.5) * mix(0.75, 0.55, vTrack) + (wideD.rg - 0.5) * 0.5; tilt.y += (texture2D(uDetail, vec2(vAt.x * 0.018, vAt.z * 0.17)).g - 0.5) * 1.15 * vTrack;
        normal = normalize(normal + mat3(viewMatrix) * vec3(tilt.x, 0.0, tilt.y) * (1.0 - cliff * 0.6));`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        // Lava light on the walls above it, and in the cracks of the ground far from the track.
        float hot = uGlow * (smoothstep(-5.0, -18.0, vAt.y) * 0.75 + (1.0 - vTrack) * (1.0 - cliff) * smoothstep(0.02, 0.0, abs(wideD.b - 0.5)) * smoothstep(-9.0, -13.0, vAt.z) * 1.6 * (0.7 + 0.3 * sin(uTime + vAt.x)));
        totalEmissiveRadiance += uLiquid * hot;`);
  };
}
function colourAt(x, z, y, slope, c) {
  // Dry earth on the track, the land's own cover beside it.
  const out = z < BACK ? BACK - z : z > FRONT ? z - FRONT : 0, k = smoothstep(out, 0.4, 3.5), n = vn(x * 0.12, z * 0.15), soil = of(L.soil);
  c.copy(soil).lerp(WHITE, DARK ? 0.1 : 0.25); if (out < 1.2) c.lerp(_c.copy(soil).lerp(BLACK, LK === 'volcano' ? 0.45 : 0.3), (DARK ? 1 : 0.35) * (1 - smoothstep(out, 0, 1.2))); if (out <= 0) { const line = Math.exp(-(((z + 0.1) / 0.5) ** 2)) + 0.8 * Math.exp(-(((z + 2.3) / 0.5) ** 2)) + 0.6 * Math.exp(-(((z + 4) / 0.5) ** 2)); c.lerp(BLACK, 0.26 * line * (0.6 + 0.4 * n)); }
  if (L.tufts > 30) { _c.copy(L.grass).lerp(BLACK, 0.12 + 0.2 * n); c.lerp(_c, k * clamp((L.tufts - 20) / 130, 0.1, 1) * smoothstep(n + slope * 0.2, 0.15, 0.6)); }
  if (L.sea && y < LIQUID + 5) c.lerp(L.strata, smoothstep(LIQUID + 5 - y, 0, 4) * 0.6);
  if (LK === 'moon') c.lerp(WHITE, 0.08 * n);
  return c;
}
const _c = new THREE.Color();
function strip(x0, rows, cols) {
  const N = cols.length, M = rows.length, pos = new Float32Array(N * M * 3), nor = new Float32Array(N * M * 3), col = new Float32Array(N * M * 3), tr = new Float32Array(N * M), index = [], c = new THREE.Color();
  for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) {
    const k = j * N + i, x = cols[i], z = rows[j], y = groundAt(x, z) - (rows === FARZ && j === 0 ? 1.2 : 0), e = rows === NEAR ? 0.2 : 1.4, dx = (groundAt(x + e, z) - groundAt(x - e, z)) / (2 * e), dz = (groundAt(x, z + e) - groundAt(x, z - e)) / (2 * e), l = Math.hypot(dx, 1, dz);
    pos.set([x, y, z], k * 3); nor.set([-dx / l, 1 / l, -dz / l], k * 3); colourAt(x, z, y, 1 / l, c); col.set([c.r, c.g, c.b], k * 3); tr[k] = z <= FRONT + 0.1 && z >= BACK - 0.1 ? 1 : 0;
    if (i < N - 1 && j < M - 1) index.push(k, k + 1, k + N, k + 1, k + N + 1, k + N);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('aTrack', new THREE.BufferAttribute(tr, 1)); g.setIndex(index);
  const m = new THREE.Mesh(g, groundMat); m.receiveShadow = true; m.castShadow = rows === NEAR; scene.add(m); return m;
}
const _rows = () => [NEAR, FARZ];
// A piece of land in three sittings, so no single picture has to wait for all of it.
function* makeChunk(n) {
  const x0 = n * CHUNK, x1 = x0 + CHUNK, cols = []; for (let x = x0; x <= x1; x += 0.5) cols.push(x);
  for (const k of track.k) if (k.x > x0 && k.x < x1 && Math.abs(k.x * 2 - Math.round(k.x * 2)) > 0.04) cols.push(k.x);
  cols.sort((a, b) => a - b); const wide = []; for (let x = x0; x <= x1; x += 4) wide.push(x);
  const c = { meshes: [], props: [] }; c.meshes.push(strip(x0, NEAR, cols)); chunks.set(n, c); yield; c.meshes.push(strip(x0, FARZ, wide)); yield; decorate(c, n, x0, x1); refillSoon = true;
}
let building = null;
function dropChunk(n) { for (const m of chunks.get(n).meshes) { scene.remove(m); m.geometry.dispose(); } chunks.delete(n); }

// --- what stands on it ---------------------------------------------------------------------
let fixed = {}, live = {}, paper = {}, soft, crisp;
const inGap = (x, room = 2) => track.gaps.some(g => x > g.a - room && x < g.b + room);
function model(name) {
  const kind = +(/\d+$/.exec(name)?.[0] ?? 0), base = name.replace(/\d+$/, '');
  if (base === 'rock') return MODELS.boulder(LK === 'stadium' ? LANDS.mesa.rock : L.rock)(1 + kind * 4);
  if (base === 'banner') return bannerModel([hex(P.accent), hex(P.magenta)][kind]); if (base === 'footing') return new Kit().add(new THREE.BoxGeometry(16, 7, 23), INK.clone().lerp(hex(P.blue), 0.12), { at: [0, -3.45, -10.6], paint: (c, p, n, i) => (p.getY(i) < 0 ? c.lerp(BLACK, 0.5) : c) }).done(); if (base === 'tuft') return MODELS.tuft(L.grass); if (base === 'flag') return MODELS.flag([hex(P.accent), HOT, hex(P.red), PALE][kind]); if (base === 'fan') return fanModel();
  return MODELS[base](kind);
}
function fixedPool(name) {
  const key = (/^(rock|tuft)/.test(name) ? LK + ':' : '') + name; if (fixed[key]) return fixed[key];
  if (name.startsWith('board')) return fixed[key] = new Pool(new THREE.PlaneGeometry(4, 1).translate(0, 0.72, 0), 40, boardMaterial(+name.slice(5)));
  const people = name === 'person' || name === 'fan', printed = { flag: () => sheet([-0.98, 1.1, 0.96, 0.52], null, [['ICON', -0.36, 1.36, 0.24, INK]], 256), banner: () => sheet([-0.1, 0.4, 1.3, 4.6], null, [['OMARCHY', 0.52, 2.55, 3.1, PALE, Math.PI / 2]], 256), boat: () => sheet([-3, 0, 6, 8], null, [['ICON', -0.9, 3, 1.1, INK]], 256) }[name.replace(/\d+$/, '')];
  return fixed[key] = new Pool(model(name), name === 'tuft' ? 2600 : name === 'fan' ? 2600 : people ? 500 : 260, printed ? paper[name.replace(/\d+$/, '')] ??= modelMaterial({}, printed()) : /^(rock|spike)/.test(name) ? crisp : soft, { tint: people, shadow: !['tuft', 'fan', 'butte0', 'butte1', 'cone', 'stand', 'footing'].includes(name) });
}
// A tall bent flag on a pole, and the airship over the stadium.
function bannerModel(color) {
  const kit = new Kit(), shape = new THREE.Shape([[0.06, 0.6], [0.95, 0.9], [1.0, 3.6], [0.86, 4.35], [0.5, 4.8], [0.06, 4.9]].map(p => new THREE.Vector2(...p))), dark = color.clone().lerp(BLACK, 0.3);
  kit.add(cyl(0.035, 0.05, 5, 6), PALE, { at: [0, 2.5, 0] }).add(cyl(0.3, 0.36, 0.14, 10), INK, { at: [0, 0.07, 0] });
  for (const s of [0, Math.PI]) { const f = new THREE.ShapeGeometry(shape); if (s) { const ix = f.index.array; for (let i = 0; i < ix.length; i += 3) [ix[i], ix[i + 1]] = [ix[i + 1], ix[i]]; f.computeVertexNormals(); } f.translate(0, 0, s ? -0.012 : 0.012); kit.add(f, dark, { glow: 0.1 }); } return kit.done();
}
function blimp() {
  const kit = new Kit(), skin = hex(P.accent).lerp(BLACK, 0.35), fin = INK.clone().lerp(hex(P.accent), 0.25);
  kit.add(new THREE.SphereGeometry(1, 40, 24), skin, { scale: [8.4, 2.5, 2.5], glow: 0.35, paint: (c, p, n) => (Math.abs(n.y) > 0.82 ? c.copy(PALE).lerp(BLACK, 0.25) : c) });
  for (const a of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) kit.add(slab([[-8.6, 0.5], [-8.2, 3], [-6.6, 2.6], [-5.6, 1]], 0.16, 0.04), fin, { rot: [a, 0, 0] });
  kit.add(box(3, 0.8, 1, 0.3), INK, { at: [0.8, -2.75, 0] }).add(box(2.4, 0.28, 1.06, 0.05), HOT, { at: [0.9, -2.65, 0], glow: 1.6 }); for (const x of [-6, -2, 2, 6]) kit.add(ball(0.13, 8, 6), HOT, { at: [x, -2.5 * Math.sqrt(1 - (x / 8.4) ** 2), 0], glow: 3 }); return kit.done();
}
const SHIRTS = [P.red, P.yellow, P.green, P.cyan, P.magenta, P.orange, P.foreground, P.blue].map(c => hex(c).lerp(BLACK, 0.15));
const WORDS = [['BRAAP', P.accent], ['OMARCHY', P.green], ['LABZERO', P.magenta], ['FULL SEND', P.orange]];
function words(text, back, front, w = 512, h = 128, check = false) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.fillStyle = back; g.fillRect(0, 0, w, h);
  if (check) { g.fillStyle = front; for (let i = 0; i < w / 16; i++) for (let j = 0; j < 8; j++) if ((i + j) % 2 && (j < 2 || j > 5)) g.fillRect(i * 16, j * h / 8, 16, h / 8); } else { g.fillStyle = front; g.globalAlpha = 0.25; for (let i = -2; i < 12; i++) { g.beginPath(); g.moveTo(i * 60, h); g.lineTo(i * 60 + 70, 0); g.lineTo(i * 60 + 90, 0); g.lineTo(i * 60 + 20, h); g.fill(); } g.globalAlpha = 1; }
  let size = h * 0.72; do { g.font = `italic 900 ${size}px ui-sans-serif, system-ui, sans-serif`; size -= 2; } while (g.measureText(text).width > w * 0.86); g.textAlign = 'center'; g.textBaseline = 'middle'; if (check) { g.fillStyle = back; g.fillRect(w * 0.5 - g.measureText(text).width / 2 - 16, h * 0.16, g.measureText(text).width + 32, h * 0.68); } if (text === 'OMARCHY') stamp(g, text, w / 2, h / 2, w * 0.8, front); else { g.fillStyle = front; g.fillText(text, w / 2, h * 0.54); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
const boardMaterial = i => new THREE.MeshLambertMaterial({ map: words(WORDS[i][0], css(hex(WORDS[i][1]).lerp(BLACK, 0.25)), css(PALE)), side: THREE.DoubleSide });
function decorate(chunk, n, x0, x1) {
  const r = seeded(n * 991 + spec.seed * 7), put = (name, x, y, z, ry = 0, s = 1, color = null, rx = 0, rz = 0) => chunk.props.push({ name, m: place(x, y, z, rx, ry, rz, s).clone(), color, x, room: /^(butte|cone)/.test(name) ? 70 : name === 'stand' || name === 'footing' || name === 'beam' ? 34 : 9 + 8 * s });
  for (const [name, many, z0, z1, s0, s1, front] of GROWS[LK]) for (let i = many * CHUNK / 32; i > 0; i--) {
    if (r() > i) break; const x = lerp(x0, x1, r()), q = r(), z = front && r() < 0.28 ? lerp(5.5, 9, r()) : lerp(z0, z1, q * q), y = groundAt(x, z), s = lerp(s0, s1, r()) * (front && z > 0 ? 0.6 : 1); if (inGap(x, 5) || y < LIQUID + 1 && L.sea) continue;
    put(name, x, y - 0.12, z, /butte/.test(name) ? r() : r() * TAU, s);
  }
  for (let i = 0; i < L.tufts; i++) { const x = lerp(x0, x1, r()), q = r(), z = r() < 0.3 ? lerp(4, 11, r()) : lerp(-6.4, -26, q * q), y = groundAt(x, z); if (inGap(x, 3) || vn(x * 0.12, z * 0.15) < 0.25) continue; put('tuft', x, y - 0.03, z, r() * TAU, lerp(0.7, 1.5, r()) * (z > 0 ? 0.75 : 1)); }
  for (let x = Math.ceil(x0 / 9) * 9; x < x1; x += 9) if (!inGap(x, 1)) { const i = Math.round(x / 9); put('flag' + (i % 2 ? 0 : 1), x, groundAt(x, -5.5), -5.5, 0, 1); if (i % 2) put('flag' + (i % 4 === 1 ? 2 : 3), x + 4, groundAt(x + 4, 3.7), 3.7, 0, 0.5); }
  if (r() < (LK === 'stadium' ? 1 : 0.5)) { const i = Math.floor(r() * 4), from = x0 + 4 + r() * 12; for (let j = 0; j < 4; j++) { const x = from + j * 4.1; if (inGap(x, 3)) continue; const a = groundAt(x - 2, -6.6), b = groundAt(x + 2, -6.6); if (Math.abs(a - b) > 1.6) continue; put('board' + (j % 2 ? 1 : i), x, (a + b) / 2, -6.6, 0, 1, null, 0, Math.atan2(b - a, 4)); } }
  for (const m of track.marks) if (m.type === 'canyon' && m.x >= x0 && m.x < x1) {
    // A wooden deck laid on the last metres before the lip, following its curve, and a trestle down the cliff.
    const lip = m.x + 10, mid = (BACK + FRONT) / 2; for (let i = 0; i < 17; i++) { const x = lip - 0.3 - i * 0.56; put('plank', x, track.h(x) + 0.03, mid, 0, 1, null, 0, Math.atan(track.slope(Math.min(x, lip - 0.2)))); }
    put('trestle', lip + 0.25, track.h(lip - 0.05), mid); for (const z of [BACK, FRONT]) put('flag2', lip - 0.3, track.h(lip - 0.3), z, 0, 1.5);
  }
  for (const g of track.gates) if (g.x >= x0 && g.x < x1) { put(g.last ? 'finish' : 'arch', g.x, g.y, 0); put(g.last ? 'signEnd' : 'signFuel', g.x - 1, g.y + 5.3, -1.2); if (LK !== 'stadium' && LK !== 'moon') for (let i = 0; i < (g.last ? 90 : 44); i++) { const x = g.x + lerp(-13, g.last ? 26 : 13, r()), z = -8 - r() * 5; put('person', x, groundAt(x, z), z, r() * 0.8 - 0.4, 0.95 + r() * 0.15, SHIRTS[Math.floor(r() * 8)]); } else if (LK === 'moon') put('dome', g.x + 4, groundAt(g.x + 4, -17), -17, 0.4, 0.8); for (const [a, z] of [[-3, -6.9], [3, -6.9], [5, -7]]) put('hay', g.x + a, groundAt(g.x + a, z), z, r() * 0.3); }
  for (const g of track.gates) if (g.x >= x0 && g.x < x1) for (let i = 0; i < 6; i++) { const x = g.x - 17 + i * 6.8 + (i > 2 ? 2 : 0); put('banner' + i % 2, x, groundAt(x, -7.3), -7.3, 0, LK === 'stadium' ? 0.8 : 1); }
  if (LK === 'stadium') for (let x = Math.ceil(x0 / 16) * 16; x < x1; x += 16) { const y = Math.max(...[0, 4, 8, 12, 16].map(a => groundAt(x + a, -12.5))); put('stand', x + 8, y, -14); put('footing', x + 8, y, -14); for (let row = 0; row < 12; row++) for (let i = 0; i < 12; i++) if (r() < 0.82) put('fan', x + 1.3 + i * 1.25 + r() * 0.3, y + row * 1.15 + 1, -14 - row * 1.75, 0, 1, SHIRTS[Math.floor(r() * 8)]); if (Math.round(x / 16) % 3 === 0) { put('tower', x, y, -12, 0, 1); put('beam', x, y + 24.5, -11.4, 0, 1, null, 0.5); } }
  if (LK === 'volcano' && n % 7 === 3) put('cone', x0 + 30, -14, -205, n, 1);
  if (LK === 'coast') { if (n % 2) put('boat' + (n % 4 === 1 ? 0 : 1), x0 + r() * 30, LIQUID + 0.3, -95 - r() * 70, r() < 0.5 ? 0 : Math.PI, 1.2 + r()); }
}
const _view = new THREE.Frustum(), _ball = new THREE.Sphere(), _M2 = new THREE.Matrix4(), _look = new THREE.Vector3(), seen = { at: new THREE.Vector3(), dir: new THREE.Vector3(), fov: 0 };
const moved = () => seen.at.distanceToSquared(camera.position) > 25 || seen.dir.dot(camera.getWorldDirection(_look)) < 0.992 || Math.abs(seen.fov - camera.fov) > 3;
function refill() {
  for (const k in fixed) fixed[k].n = 0;
  // Only what the camera can see, or will see within the next few metres.
  camera.updateMatrixWorld(); _view.setFromProjectionMatrix(_M2.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); seen.at.copy(camera.position); camera.getWorldDirection(seen.dir); seen.fov = camera.fov;
  for (const c of chunks.values()) for (const p of c.props) { _ball.center.setFromMatrixPosition(p.m); _ball.radius = p.room; if (_view.intersectsSphere(_ball)) fixedPool(p.name).put(p.m, p.color); }
  // The first picture of a track shows one of everything, too small to see: then it all sits ready in the graphics chip.
  if (warm > 0) { warm--; refillSoon = true; camera.getWorldDirection(_look).multiplyScalar(9).add(camera.position); for (const k in fixed) fixed[k].put(place(_look.x, _look.y, _look.z, 0, 0, 0, 0.0004), WHITE); }
  for (const k in fixed) fixed[k].end();
}
let refillSoon = true, warm = 3;
function growWorld(x, all = false) {
  const a = Math.floor((x - 62) / CHUNK), b = Math.floor((x + 225) / CHUNK); let made = 0; track.grow((b + 2) * CHUNK);
  for (const n of [...chunks.keys()]) if (n < a || n > b) { dropChunk(n); made++; }
  if (all) building = null; for (let n = a; n <= b; n++) if (!chunks.has(n) && (all || !building)) { building = makeChunk(n); if (!all) break; while (!building.next().done); building = null; }
  if (building && building.next().done) building = null;
  refillSoon ||= made > 0;
}

// --- the sky, and the water or lava far below --------------------------------------------------
let sky, liquid, motes, lamp, fill, hemi;
const skyU = { uTop: { value: hex('#000') }, uLow: { value: hex('#000') }, uSun: { value: hex('#000') }, uPeak: { value: hex('#000') }, uPeak2: { value: hex('#000') }, uSunDir: { value: new THREE.Vector3(1, 0, 0) }, uSize: { value: 1 }, uStars: { value: 0 }, uClouds: { value: 1 }, uRidge: { value: 0 }, uShift: { value: 0 }, uEarth: { value: hex(P.blue) }, uLand: { value: hex(P.green) }, uDetail: world.uDetail, uTime: shared.uTime };
function buildSky() {
  sky = new THREE.Mesh(new THREE.SphereGeometry(300, 48, 32), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: skyU,
    vertexShader: 'varying vec3 d; void main(){ d = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }',
    fragmentShader: `varying vec3 d; uniform vec3 uTop, uLow, uSun, uPeak, uPeak2, uSunDir, uEarth, uLand; uniform float uSize, uStars, uClouds, uShift, uTime; uniform int uRidge; uniform sampler2D uDetail;
      float h1(vec2 p){ vec3 q = fract(p.xyx * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
      float T(vec2 p){ return texture2D(uDetail, p).b; }
      float ridge(float a, float far){
        float n = T(vec2(a * 0.11 + far * 0.37, 0.13 + far * 0.4)), m = T(vec2(a * 0.43 + far * 0.2, 0.71)), f = T(vec2(a * 1.7, 0.4 + far * 0.3));
        if (uRidge == 0) { float big = smoothstep(0.52, 0.535, n + (m - 0.5) * 0.08), mid = smoothstep(0.6, 0.61, n * 0.6 + m * 0.4); return 0.015 + 0.022 * f + 0.062 * big + 0.045 * mid + 0.01 * big * f; }
        if (uRidge == 1) return 0.02 + 0.27 * pow(n, 1.5) + 0.08 * abs(m - 0.5) + 0.02 * f;
        if (uRidge == 2) return -0.02 + 0.075 * smoothstep(0.56, 0.8, n) + 0.02 * smoothstep(0.5, 0.7, n) * f;
        if (uRidge == 3) return 0.0;
        if (uRidge == 4) return 0.01 + 0.22 * pow(n, 1.8) + 0.09 * abs(m - 0.5) + 0.03 * f;
        return 0.012 + 0.07 * n * n + 0.012 * f; }
      void main(){
        vec3 v = normalize(d); float up = v.y, a = atan(-v.z, v.x), sd = dot(v, uSunDir);
        float haze = exp(-max(up, 0.0) * 5.5); vec3 col = mix(uTop, uLow, haze);
        col += uSun * (pow(max(sd, 0.0), 7.0) * 0.2 + pow(max(sd, 0.0), 60.0) * 0.28) * step(0.01, uSize) * (uRidge == 5 ? 0.12 : 1.0);
        // Stars, then clouds lit from below by the low sun.
        vec2 g = vec2(a * 62.0, up * 66.0), c = floor(g); float r = h1(c); col += vec3(1.0) * uStars * step(0.93, r) * smoothstep(0.2, 0.0, length(fract(g) - 0.3 - 0.4 * vec2(h1(c + 3.0), h1(c + 8.0)))) * (0.25 + 5.0 * (r - 0.93)) * (0.75 + 0.25 * sin(uTime * 3.0 + r * 900.0)) * smoothstep(0.0, 0.12, up) * (1.0 - haze * 0.6);
        float r0 = cos(0.02 * uSize * 2.6), disc = smoothstep(r0 - 0.00008, r0 + 0.00008, sd) * step(0.01, uSize);
        col = mix(col, uSun * 1.75, disc);
        if (uClouds > 0.0 && up > 0.004) {
          vec2 q = v.xz / (up + 0.11); float n = T(q * 0.021 + vec2(uTime * 0.0011 + uShift * 0.00008, 0.0)) * 0.62 + T(q * vec2(0.055, 0.075) + vec2(uTime * 0.002, 0.3)) * 0.38, n2 = T(q * 0.021 + uSunDir.xz * 0.02 + vec2(uTime * 0.0011 + uShift * 0.00008, 0.0)) * 0.62 + T(q * vec2(0.055, 0.075) + vec2(uTime * 0.002, 0.3)) * 0.38;
          float thick = smoothstep(0.47, 0.66, n) * uClouds * smoothstep(0.004, 0.07, up), edge = clamp((n - n2) * 5.0 + 0.5, 0.0, 1.0); vec3 lit = mix(mix(uTop, uLow, 0.45) * 0.75, mix(uLow, uSun, 0.55) * 1.12, edge * (0.45 + 0.55 * pow(max(sd, 0.0), 2.0)) + 0.16);
          col = mix(col, lit, thick * 0.82); }
        if (uRidge == 5) { vec3 e = normalize(vec3(0.62, 0.25, -0.74)), x = normalize(cross(e, vec3(0, 1, 0))), y = cross(x, e); vec2 p = vec2(dot(v, x), dot(v, y)) / 0.085; float l = length(p);
          if (l < 1.0 && dot(v, e) > 0.0) { vec3 n = vec3(p, sqrt(1.0 - l * l)); float lit = smoothstep(-0.15, 0.55, dot(n, normalize(vec3(0.75, 0.3, 0.35)))); vec2 w = vec2(atan(n.x, n.z) * 0.16 + uTime * 0.0015, n.y * 0.22); float ground = smoothstep(0.5, 0.56, T(w)), cl = smoothstep(0.52, 0.75, T(w * 1.7 + 0.4)); vec3 e2 = mix(mix(uEarth, uLand * 0.7, ground), vec3(1.0), cl * 0.85); col = e2 * (0.04 + 1.1 * lit) + uEarth * pow(l, 5.0) * 0.6 * lit; }
          col += uEarth * 0.45 * exp(-max(0.0, l - 1.0) * 9.0) * step(1.0, l); }
        for (int i = 0; i < 2; i++) { float far = 1.0 - float(i), top = ridge(a + uShift * (0.00028 + 0.0004 * (1.0 - far)), far) * (0.8 + 0.55 * far) + 0.01 * far, k = smoothstep(0.0, 0.0022, top - up); vec3 p = mix(uPeak, uPeak2, far); float slope = T(vec2(a * 3.0 + up * 4.0, up * 9.0 + far)); p *= 0.8 + 0.4 * slope; p = mix(p, uLow, 0.3 * exp(-max(up, 0.0) * 26.0) + 0.12 * far); col = mix(col, p, k); }
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  sky.renderOrder = 5; sky.frustumCulled = false; scene.add(sky);
  liquid = new THREE.Mesh(new THREE.PlaneGeometry(760, 420).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
    fog: false, uniforms: { ...world, uLow: skyU.uLow, uTop: skyU.uTop, uSun: skyU.uSun, uSunDir: skyU.uSunDir, uFog: { value: new THREE.Vector2(60, 330) } },
    vertexShader: 'varying vec3 vAt; void main(){ vec4 p = modelMatrix * vec4(position, 1.0); vAt = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }',
    fragmentShader: `varying vec3 vAt; uniform sampler2D uDetail; uniform vec3 uLiquid, uLow, uTop, uSun, uSunDir; uniform float uTime, uGlow; uniform vec2 uFog;
      void main(){ vec3 e = vAt - cameraPosition; float far = length(e); e /= far; vec4 a = texture2D(uDetail, vAt.xz * 0.03 + vec2(uTime * 0.011, uTime * 0.007)), b = texture2D(uDetail, vAt.xz * 0.083 - vec2(uTime * 0.017, -uTime * 0.01)); vec3 col;
        if (uGlow > 0.0) { float crust = smoothstep(0.36, 0.62, a.b * 0.62 + b.b * 0.38); col = mix(uLiquid * 2.1, uLiquid * 0.06, crust) + uLiquid * 0.5 * smoothstep(0.1, 0.0, abs(a.b * 0.62 + b.b * 0.38 - 0.47)); col = mix(col, uLow, smoothstep(uFog.x, uFog.y, far) * 0.8); }
        else { vec2 t = (a.rg + b.rg - 1.0) * 0.55 * exp(-far * 0.004); vec3 n = normalize(vec3(t.x, 1.0, t.y)), r = reflect(e, n); r.y = abs(r.y); float fr = 0.03 + 0.62 * pow(1.0 - max(dot(-e, n), 0.0), 5.0); vec3 skyc = mix(uTop, uLow, exp(-r.y * 4.0)); col = mix(uLiquid * (0.75 + 0.5 * a.b), skyc, fr); col += uSun * (pow(max(dot(r, uSunDir), 0.0), 260.0) * 3.2 + pow(max(dot(r, uSunDir), 0.0), 24.0) * 0.22); col = mix(col, uLow, smoothstep(uFog.x, uFog.y, far) * 0.65); }
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  liquid.frustumCulled = false; scene.add(liquid);
  // What floats in the air: pollen, sparks from the volcano, confetti.
  const N = 420, at = new Float32Array(N * 3); for (let i = 0; i < N; i++) at.set([fxr(0, 60), fxr(0, 22), fxr(0, 44)], i * 3);
  motes = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(at, 3)), new THREE.ShaderMaterial({
    uniforms: { uTime: shared.uTime, uScale: { value: 1 }, uEye: { value: new THREE.Vector3() }, uA: { value: hex('#fff') }, uB: { value: hex('#fff') }, uC: { value: hex('#fff') }, uGo: { value: new THREE.Vector3() }, uBig: { value: 0.08 }, uShine: { value: 1 } }, transparent: true, depthWrite: false,
    vertexShader: 'uniform float uTime, uScale, uBig; uniform vec3 uEye, uGo, uA, uB, uC; varying float vA; varying vec3 vC; void main(){ float s = fract(position.x * 3.7 + position.z * 1.3); vec3 size = vec3(60.0, 22.0, 44.0), low = uEye + vec3(-14.0, -9.0, -40.0), p = position + uGo * uTime * (0.6 + 0.8 * s) + vec3(sin(uTime * 1.3 + s * 40.0), sin(uTime * 0.9 + s * 70.0) * 0.6, 0.0); p = mod(p - low, size) + low; vec4 v = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * v; gl_PointSize = clamp(uBig * (0.5 + s) * uScale / -v.z, 1.0, 22.0); vA = smoothstep(2.0, 6.0, -v.z) * (0.45 + 0.55 * sin(uTime * 4.0 + s * 90.0) * 0.5 + 0.27); vC = s < 0.4 ? uA : s < 0.75 ? uB : uC; }',
    fragmentShader: 'uniform float uShine; varying float vA; varying vec3 vC; void main(){ gl_FragColor = vec4(vC * uShine, vA * smoothstep(1.0, 0.1, length(gl_PointCoord - 0.5) * 2.0));\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}',
  }));
  motes.frustumCulled = false; motes.renderOrder = 8; scene.add(motes);
}
// Puts on the chosen track's land: colours, light, air.
function wear(next) {
  spec = next; LK = spec.land; WHEN = spec.when; L = LANDS[LK]; G_ = gravityOf(LK); building = null;
  for (const n of [...chunks.keys()]) dropChunk(n);
  const top = of(L.top), low = of(L.low), sunC = of(L.sun), day = !DARK, put = (u, c) => u.value.copy(c);
  put(skyU.uTop, day ? top.clone().lerp(WHITE, 0.55) : top); put(skyU.uLow, day ? low.clone().lerp(WHITE, 0.6) : low); put(skyU.uSun, sunC);
  put(skyU.uPeak2, L.rock.clone().lerp(low, day ? 0.7 : 0.55)); put(skyU.uPeak, L.rock.clone().lerp(low, day ? 0.5 : 0.28).lerp(top, 0.22)); skyU.uRidge.value = L.ridge; skyU.uSize.value = of(L.sunSize); skyU.uStars.value = day ? 0 : of(L.stars); skyU.uClouds.value = of(L.clouds);
  const [el, az] = L.sunAt, a = 0.62 + (az - 0.1) + (WHEN ? 0.18 : 0); skyU.uSunDir.value.set(Math.cos(a) * Math.sqrt(1 - el * el), el * (WHEN ? 0.6 : 0.85), -Math.sin(a) * Math.sqrt(1 - el * el)).normalize();
  put(world.uRock, L.rock); put(world.uStrata, L.strata); world.uGlow.value = L.lava ? (DARK ? 1 : 0.5) : 0; put(world.uLiquid, of(L.liquid) ?? mix(P.blue, P.background, 0.5));
  liquid.visible = LK !== 'moon' && LK !== 'stadium' && LK !== 'mesa'; liquid.position.y = LIQUID;
  scene.fog.color.copy(skyU.uLow.value).lerp(skyU.uTop.value, LK === 'moon' ? 0.6 : 0.16); scene.fog.near = { moon: 200, pines: 30, mesa: 80, volcano: 60 }[LK] ?? 70; scene.fog.far = { moon: 600, pines: 205, mesa: 380, volcano: 300 }[LK] ?? 320; scene.background.copy(scene.fog.color);
  const lightC = LK === 'stadium' ? mix(P.blue, '#ffffff', 0.82) : sunC.clone().lerp(WHITE, WHEN ? 0.12 : 0.3);
  sun.color.copy(lightC); sun.intensity = DARK ? { mesa: [3.9, 2.9], pines: [3.4, 3.0], coast: [4.2, 3.4], stadium: [3.4, 3.4], volcano: [3.0, 2.6], moon: [4.6, 3.0] }[LK][WHEN] : 2.9;
  hemi.color.copy(top).lerp(low, 0.4).lerp(WHITE, LK === 'moon' ? 0 : 0.22); hemi.groundColor.copy(of(L.soil)).lerp(low, LK === 'volcano' ? 0.1 : 0.3); if (LK === 'volcano') hemi.color.copy(mix(P.blue, '#ffffff', 0.35)).lerp(low, 0.3); hemi.intensity = DARK ? { mesa: 1.25, pines: 1.5, coast: 1.5, stadium: 1.35, volcano: 1.5, moon: 0.45 }[LK] : 2.1;
  fill.color.copy(LK === 'volcano' ? mix(P.orange, '#ffffff', 0.25) : mix(P.blue, '#ffffff', 0.6)); fill.intensity = DARK ? { mesa: 1.0, pines: 0.95, coast: 1.0, stadium: 1.6, volcano: 1.25, moon: 0.8 }[LK] : 0.5;
  shared.uRim.value.copy(sunC).multiplyScalar(DARK ? (LK === 'stadium' ? 0.35 : 0.5) : 0);
  // Everything this land can show is made ready now, behind the title, not in the middle of a ride.
  for (const name of [...GROWS[LK].map(g => g[0]), 'tuft', 'person', 'hay', 'arch', 'finish', 'signFuel', 'signEnd', 'plank', 'trestle', 'flag0', 'flag1', 'flag2', 'flag3', 'banner0', 'banner1', 'board0', 'board1', 'board2', 'board3', ...(LK === 'stadium' ? ['stand', 'footing', 'fan', 'tower', 'beam'] : LK === 'coast' ? ['boat0', 'boat1'] : LK === 'volcano' ? ['cone'] : LK === 'moon' ? ['dome'] : [])]) fixedPool(name);
  renderer.compile(scene, camera); warm = 3; refillSoon = true;
  const m = motes.material.uniforms, k = L.motes; motes.visible = k >= 0; if (k === 1) { put(m.uA, HOT); put(m.uB, PALE); put(m.uC, hex(P.green)); m.uGo.value.set(-0.6, 0.12, 0.3); m.uBig.value = 0.07; m.uShine.value = 1.3; } else if (k === 2) { put(m.uA, hex(P.orange)); put(m.uB, hex(P.red)); put(m.uC, HOT); m.uGo.value.set(-1.5, 2.6, 0.4); m.uBig.value = 0.085; m.uShine.value = 2.4; } else if (k === 3) { put(m.uA, hex(P.accent)); put(m.uB, hex(P.magenta)); put(m.uC, HOT); m.uGo.value.set(-0.5, -1.6, 0.2); m.uBig.value = 0.12; m.uShine.value = 1.1; } else { put(m.uA, PALE); put(m.uB, L.strata); put(m.uC, HOT); m.uGo.value.set(-2.2, 0.1, 0.4); m.uBig.value = 0.045; m.uShine.value = 0.9; }
}

// --- dust, clods and sparks ------------------------------------------------------------------
// kind 0 falls like a clod, 1 hangs and swells like dust, 2 shines.
const SPARKS = 1500;
let sparks, sparkAt = 0, sparkDirty = false, fxTime = 0;
function buildEffects() {
  const g = new THREE.BufferGeometry(); for (const [name, n] of [['position', 3], ['aVel', 3], ['aCol', 3], ['aLife', 4]]) g.setAttribute(name, new THREE.BufferAttribute(new Float32Array(SPARKS * n).fill(name === 'aLife' ? -99 : 0), n).setUsage(THREE.DynamicDrawUsage));
  sparks = new THREE.Points(g, new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uScale: { value: 1 }, uFall: { value: 7 }, uDetail: world.uDetail }, transparent: true, depthWrite: false,
    vertexShader: `attribute vec3 aVel, aCol; attribute vec4 aLife; uniform float uTime, uScale, uFall; varying vec3 vCol; varying float vA, vK; varying vec2 vO;
      void main(){ float t = uTime - aLife.x, k = t / aLife.y, dust = step(0.5, aLife.w) * step(aLife.w, 1.5), shine = step(1.5, aLife.w); vA = (t < 0.0 || k > 1.0) ? 0.0 : mix(1.0 - k * k, (1.0 - k) * (1.0 - k) * smoothstep(0.0, 0.06, k) * 0.5, dust); vCol = aCol * (1.0 + shine * 1.6); vK = dust; vO = vec2(fract(aLife.x * 7.13), fract(aLife.x * 3.77 + aLife.z));
        float drag = mix(1.1, 2.6, dust); vec3 p = position + aVel * (1.0 - exp(-drag * t)) / drag; p.y += mix(-uFall * t * t, 0.35 * t, max(dust, shine * 0.6)); vec4 v = modelViewMatrix * vec4(p, 1.0);
        gl_Position = vA > 0.0 ? projectionMatrix * v : vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = min(aLife.z * uScale * mix(1.0, 0.5 + 2.4 * sqrt(clamp(k, 0.0, 1.0)), dust) / -v.z, 300.0); }`,
    fragmentShader: `varying vec3 vCol; varying float vA, vK; varying vec2 vO; uniform sampler2D uDetail;
      void main(){ vec2 q = gl_PointCoord - 0.5; float d = length(q) * 2.0, puff = texture2D(uDetail, gl_PointCoord * 0.3 + vO).b; float a = mix(smoothstep(1.0, 0.6, d), smoothstep(1.0, 0.1, d + (puff - 0.5) * 1.1), vK) * vA; if (a < 0.004) discard; gl_FragColor = vec4(vCol * mix(1.0, 0.78 + 0.5 * puff - q.y * 0.45, vK), a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`,
  }));
  sparks.frustumCulled = false; sparks.renderOrder = 7; scene.add(sparks);
}
function spark(kind, x, y, z, vx, vy, vz, color, life, size) {
  const a = sparks.geometry.attributes, i = sparkAt = (sparkAt + 1) % SPARKS;
  a.position.setXYZ(i, x, y, z); a.aVel.setXYZ(i, vx, vy, vz); a.aCol.setXYZ(i, color.r, color.g, color.b); a.aLife.setXYZW(i, fxTime, life, size, kind); sparkDirty = true;
}
const dustC = new THREE.Color(), clodC = new THREE.Color();
function thrown(x, y, z, n, power, along = 0) {
  for (let i = 0; i < n; i++) { const a = fxr(0.15, Math.PI - 0.15), v = power * fxr(0.3, 1); spark(0, x + fxr(-0.4, 0.4), y, z + fxr(-0.3, 0.3), Math.cos(a) * v + along, Math.sin(a) * v, fxr(-1, 1) * power * 0.4, clodC, fxr(0.5, 1.1), fxr(0.05, 0.16)); if (i % 2) spark(1, x + fxr(-0.6, 0.6), y + 0.1, z + fxr(-0.6, 0.6), Math.cos(a) * v * 0.8 + along, Math.sin(a) * v * 0.4, fxr(-1, 1) * power * 0.35, dustC, fxr(0.8, 1.7), fxr(0.6, 1.3)); }
}

// --- bike and rider --------------------------------------------------------------------------
// @bike.js
const LIMBS = [['torso', 'neck', 'hip', 0.62], ['upper', 'sL', 'eL', 0.3], ['upper', 'sR', 'eR', 0.3], ['fore', 'eL', 'hL', 0.29], ['fore', 'eR', 'hR', 0.29], ['thigh', 'pL', 'kL', 0.44], ['thigh', 'pR', 'kR', 0.44], ['shin', 'kL', 'fL', 0.45], ['shin', 'kR', 'fR', 0.45]];
const STICKS = [['neck', 'hip', 0.62], ['head', 'neck', 0.24], ['head', 'hip', 0.8], ['neck', 'sL', 0.19], ['neck', 'sR', 0.19], ['sL', 'sR', 0.38], ['hip', 'pL', 0.1], ['hip', 'pR', 0.1], ['pL', 'pR', 0.2], ['sL', 'pL', 0.63], ['sR', 'pR', 0.63], ['sL', 'pR', 0.68], ['sR', 'pL', 0.68], ...LIMBS.slice(1).map(l => [l[1], l[2], l[3]])];
const JOINTS = ['head', 'neck', 'hip', 'sL', 'sR', 'eL', 'eR', 'hL', 'hR', 'pL', 'pR', 'kL', 'kR', 'fL', 'fR'];
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _x = new THREE.Vector3(), _y = new THREE.Vector3(), _z = new THREE.Vector3(), _M = new THREE.Matrix4(), _fwd = new THREE.Vector3(), _out = new THREE.Vector3();
function bend(A, B, l1, l2, pole, out) {                             // the knee or elbow between two joints
  _a.subVectors(B, A); const d = clamp(_a.length(), 0.05, l1 + l2 - 0.002), k = (l1 * l1 - l2 * l2 + d * d) / (2 * d); _a.normalize(); _b.copy(pole).addScaledVector(_a, -pole.dot(_a)).normalize();
  return out.copy(A).addScaledVector(_a, k).addScaledVector(_b, Math.sqrt(Math.max(0, l1 * l1 - k * k)));
}
// Where the body goes in each trick, in metres from the middle of the bike: x forward, y up, z to each side.
// body, legs: which way the chest and the knees look. A foot with a fourth number is placed as it is, not mirrored.
const POSES = [
  { neck: [-0.02, 1.14], hip: [-0.26, 0.57], head: [0.07, 0.23], hands: [-0.2, 1.53, 0.5] },
  { neck: [-0.07, 0.96], hip: [-0.67, 1.1], head: [0.19, 0.12], feet: [-1.5, 1.24, 0.16], knee: [0, -1, 0.1], body: [0.15, -1], legs: [0.15, -1] },
  { neck: [0.06, 1.1], hip: [-0.36, 0.7], side: 0.12, footL: [-1.02, 0.72, 0.5, 1], footR: [-0.1, -0.2, 0.26], knee: [0.8, 0.3, 0.5] },
  { neck: [0.0, 1.15], hip: [-0.22, 0.58], head: [0.08, 0.22], feet: [0.5, 1.02, 0.05], knee: [0, 0.6, 1.5], legs: [-0.3, 1] },
  { neck: [0.15, 1.2], hip: [-0.38, 0.95], hands: [0.42, 0.74, 0.12], feet: [-0.34, 0.7, 0.16], knee: [1, 0.4, 0.2], whip: true },
  { neck: [0.1, 2.06], hip: [0.0, 1.45], head: [0.07, 0.23], hands: [0.06, 2.55, 0.42], feet: [0.33, 0.68, 0.2], knee: [1, 0.2, 0.45] },
];
class Rider {
  constructor(color, z) { this.color = color; this.z = z; this.j = {}; this.o = {}; for (const n of JOINTS) { this.j[n] = new THREE.Vector3(); this.o[n] = new THREE.Vector3(); } this.doll = false; this.M = new THREE.Matrix4(); this.lean = 0; this.low = 0; this.yaw = 0; this.yawTo = 0; this.front = new THREE.Vector3(1, 0, 0); this.look = this.front.clone(); this.legs = this.front.clone(); this.B = new THREE.Matrix4(); this.loose = null; this.dip = 0; this.dv = 0; this.vy = 0; this.was = false; }
  // Sits (well, stands) on bike b.
  sit(b, dt) {
    this.doll = false; this.loose = null; this.lean = damp(this.lean, b.lean, 14, dt); 
    // The body has its own weight: when the bike stops falling it keeps going down, the legs and arms fold, then push back up.
    const jolt = b.ground || this.was ? b.vy - this.vy : 0; this.vy = b.vy; this.was = b.ground; if (dt > 0.1 || Math.abs(jolt) > 25) this.dip = this.dv = 0; else { this.dv += jolt * 0.75; for (let i = 0, h = dt / 4; i < 4; i++) { this.dv -= (95 * this.dip + (this.dv > 0 ? 13 : 24) * this.dv) * h; this.dip = clamp(this.dip + this.dv * h, -0.08, 0.36); if (this.dip === 0.36 && this.dv > 0) this.dv = 0; } }
    const dip = this.dip / 0.36; this.low = damp(this.low, clamp((b.boost > 0 ? 0.35 : 0) + (b.ground ? 0.15 : Math.abs(b.w) > 3 ? 0.7 : 0.05), 0, 1), 12, dt);
    // A little style in the air: the bike swings out and comes back before it lands.
    this.yaw = damp(this.yaw, !b.ground && b.air > 0.2 && b.vy > -5 && Math.abs(b.w) < 2.5 ? this.yawTo : 0, 4.2, dt); if (b.ground) this.yawTo = (hash(Math.round(b.x)) - 0.5) * 0.9;
    this.M.compose(_v.set(b.x, b.y, this.z), _q.setFromEuler(_e.set(this.yaw * 0.7, this.yaw, b.a, 'YXZ')), _s.set(1, 1, 1)); _e.order = 'XYZ';
    const back = Math.max(0, -this.lean), fwd = Math.max(0, this.lean), low = this.low, j = this.j, L3 = (n, x, y, z) => j[n].set(x, y, z);
    let nx = 0.16 - 0.34 * back + 0.24 * fwd + low * 0.1 + dip * 0.1, ny = 1.1 - 0.12 * back - 0.06 * fwd - low * 0.2 - dip * 0.3; const hx = -0.26 - 0.3 * back + 0.2 * fwd - low * 0.1 - dip * 0.12, hy = 0.56 - 0.1 * back + 0.06 * fwd - low * 0.13 - dip * 0.17;
    const reach = Math.hypot(0.42 - nx, 0.7 - ny); if (reach > 0.5) { nx += (0.42 - nx) * (1 - 0.5 / reach); ny += (0.7 - ny) * (1 - 0.5 / reach); }
    let l = Math.hypot(nx - hx, ny - hy), px = nx - (nx - hx) / l * 0.62, py = ny - (ny - hy) / l * 0.62, headX = 0.13 - 0.04 * back + dip * 0.04, headY = 0.2 - dip * 0.05;
    // A trick pulls everything from the riding pose towards its own.
    const P = b.trick >= 0 ? POSES[b.trick] : null, round = P?.whip ? smoothstep(b.ext, 0, 1) : 0, e = !P ? 0 : P.whip ? Math.min(1, Math.sin(b.ext * Math.PI) * 1.7) : smoothstep(b.ext, 0, 1), wave = Math.sin(shared.uTime.value * 7) * 0.035 * e, to = (v, t) => (t === undefined ? v : lerp(v, t, e));
    if (P) { nx = to(nx, P.neck[0]); ny = to(ny, P.neck[1]); px = to(px, P.hip[0]); py = to(py, P.hip[1] + wave * 0.4); l = Math.hypot(nx - px, ny - py); px = nx - (nx - px) / l * 0.62; py = ny - (ny - py) / l * 0.62; if (P.head) { headX = to(headX, P.head[0]); headY = to(headY, P.head[1]); } }
    const side = to(0, P?.side), bodyX = to(1, P?.body?.[0]), bodyY = to(0, P?.body?.[1]), legX = to(1, P?.legs?.[0]), legY = to(0, P?.legs?.[1]);
    L3('neck', nx, ny, side * 0.5); L3('hip', px, py, side); L3('head', nx + headX, ny + headY, side * 0.4);
    for (const [s, k] of [['L', -1], ['R', 1]]) {
      const H = P?.hands, F = P && (P['foot' + s] ?? P.feet), K = P?.knee; L3('s' + s, nx, ny - 0.03, k * 0.2 + side * 0.5); L3('p' + s, px, py, k * 0.1 + side);
      L3('h' + s, to(0.42, H?.[0]), to(0.72, H && H[1] + wave * k), k * to(0.34, H?.[2])); L3('f' + s, to(-0.04, F?.[0]), to(-0.24, F && F[1] + wave * (k + 2)), F && F.length > 3 ? lerp(k * 0.22, F[2], e) : k * to(0.22, F?.[2]));
      bend(j['s' + s], j['h' + s], 0.3, 0.29, _x.set(-0.25, 0.35, k * 1.1), j['e' + s]); bend(j['p' + s], j['f' + s], 0.44, 0.45, _x.set(to(1, K?.[0]), to(0.1, K?.[1]), k * to(0.35, K?.[2])), j['k' + s]);
    }
    this.B.copy(this.M); if (round) this.B.multiply(_M.makeTranslation(0.42, 0, 0)).multiply(_M.makeRotationY(round * TAU)).multiply(_M.makeTranslation(-0.42, 0, 0));
    this.look.set(1, 0, 0).transformDirection(this.M); this.legs.set(legX, legY, 0).normalize().transformDirection(this.M);
    for (const n of JOINTS) j[n].applyMatrix4(this.M); this.front.set(bodyX, bodyY, 0).normalize().transformDirection(this.M); this.b = b; this.spin0 = (this.spin0 ?? 0) - b.wheels[0].spin * dt; this.spin1 = (this.spin1 ?? 0) - b.wheels[1].spin * dt;
  }
  // Lets go: rider and bike fly on separately.
  fall(b, push = 1) {
    this.doll = true; for (const n of JOINTS) { const p = this.j[n], o = this.o[n], rx = p.x - b.x, ry = p.y - b.y; o.copy(p); o.x -= (b.vx * 0.85 - b.w * ry * 0.7 + fxr(-1, 1)) / 120; o.y -= (Math.max(b.vy * 0.4, 1) + b.w * rx * 0.7 + 3.2 * push + fxr(-1, 1)) / 120; o.z -= fxr(-1.6, 1.6) / 120; }
    this.loose = { x: b.x, y: b.y, z: this.z, vx: b.vx * 0.7, vy: Math.max(2, -b.vy * 0.35) + 2, vz: fxr(-2, 0.5), a: b.a, w: b.w * 0.6 - b.vx * 0.22, yaw: 0, wy: fxr(-2, 2) };
  }
  tumble(dt) {
    const n = Math.max(1, Math.round(dt * 120)), h = dt / n; if (!h) return;
    for (let s = 0; s < n; s++) {
      for (const k of JOINTS) { const p = this.j[k], o = this.o[k], vx = (p.x - o.x) * 0.9995, vy = (p.y - o.y) * 0.9995 - G_ * h * h, vz = (p.z - o.z) * 0.999; o.copy(p); p.x += vx; p.y += vy; p.z += vz; }
      for (let i = 0; i < 5; i++) { for (const [a, b, len] of STICKS) { const A = this.j[a], B = this.j[b]; _a.subVectors(B, A); const d = _a.length() || 1e-3; _a.multiplyScalar((d - len) / d * 0.5); A.add(_a); B.sub(_a); } }
      for (const k of JOINTS) { const p = this.j[k], o = this.o[k], r = k === 'head' ? 0.18 : 0.08, y = groundAt(p.x, p.z) + r; if (p.y < y) { const vy = p.y - o.y; p.y = y; o.y = y + vy * 0.25; o.x += (p.x - o.x) * 0.16; o.z += (p.z - o.z) * 0.16; } }
      const b = this.loose; b.vy -= G_ * h; b.x += b.vx * h; b.y += b.vy * h; b.z += b.vz * h; b.a += b.w * h; b.yaw += b.wy * h; const y = groundAt(b.x, b.z) + 0.34 + 0.22 * Math.abs(Math.sin(b.a)); if (b.y < y) { b.y = y; if (b.vy < -3) thrown(b.x, y - 0.3, b.z, 8, 4, b.vx * 0.3); b.vy = Math.abs(b.vy) * 0.34; b.vx *= 0.88; b.vz *= 0.8; b.w = b.w * 0.8 - b.vx * 0.03; b.wy *= 0.8; }
    }
    const b = this.loose; this.M.compose(_v.set(b.x, b.y, b.z), _q.setFromEuler(_e.set(b.yaw * 0.6, b.yaw, b.a, 'YXZ')), _s.set(1, 1, 1)); _e.order = 'XYZ'; this.front.subVectors(this.j.kL, this.j.pL).add(_a.subVectors(this.j.kR, this.j.pR)).normalize(); this.look.copy(this.front); this.legs.copy(this.front); this.B.copy(this.M);
  }
  draw() {
    const j = this.j, c = this.color;
    for (const [name, a, b, len] of LIMBS) { const A = j[a], B = j[b]; _y.subVectors(A, B); const d = _y.length() || 1; _y.divideScalar(d); const front = name === 'thigh' || name === 'shin' ? this.legs : this.front; _x.copy(front).addScaledVector(_y, -front.dot(_y)); if (_x.lengthSq() < 1e-4) _x.set(0, 1, 0); _x.normalize(); _z.crossVectors(_x, _y); _M.makeBasis(_x, _y.multiplyScalar(d / len), _z).setPosition(A); live[name].put(_M, c); }
    _y.subVectors(j.head, j.neck).normalize().lerp(_out.set(0, 1, 0), this.doll ? 0 : 0.35).normalize(); _x.copy(this.look).lerp(_out.set(1, -0.05, 0), this.doll ? 0 : 0.35); _x.addScaledVector(_y, -_x.dot(_y)).normalize(); _z.crossVectors(_x, _y); _M.makeBasis(_x, _y, _z).setPosition(j.head); live.head.put(_M, c);
    live.body.put(this.B, c); const w = this.b?.wheels ?? [{ c: 0.1 }, { c: 0.1 }], vec = (x, y) => _v.set(x, y, 0), span = (name, ax, ay, bx, by, len) => { _y.set(ax - bx, ay - by, 0); const d = _y.length(); _y.divideScalar(d); _x.set(_y.y, -_y.x, 0); _M.makeBasis(_x, _y.multiplyScalar(d / len), _z.set(0, 0, 1)).setPosition(vec(ax, ay)).premultiply(this.B); live[name].put(_M, c); };
    const y0 = DROP + w[0].c, y1 = DROP + w[1].c; span('fork', 0.46, 0.5, AXLE[1], y1, 0.94); span('arm', -0.04, -0.2, AXLE[0], y0, 0.7);
    for (const [x, y, s] of [[AXLE[0], y0, this.spin0], [AXLE[1], y1, this.spin1]]) { _M.makeRotationZ((s ?? 0) % TAU).setPosition(x, y, 0).premultiply(this.B); live.wheel.put(_M, c); }
  }
}

// @speed.js
// @sound.js
let snd = null, gear = 1, shift = 0, rpm = 0.2, revs = 0.2;
const play = (name, ...args) => { if (snd && !_muted && (state === 'playing' || name === 'tick1' || name === 'win' || name === 'lose')) snd[name](...args); };
let drawnAt = 0; setInterval(() => { if (snd && performance.now() - drawnAt > 250) snd.sleep(); }, 100);
const GEARS = [0, 8, 14, 21, 28, 60];
function drawSound(dt) {
  drawnAt = performance.now(); if (!snd && _audio?.state === 'running') snd = makeSound(_audio); if (!snd) return;
  // The gearbox: the engine climbs, drops a little at each change, and screams when the wheel is off the ground.
  const v = Math.max(0, me.vx), riding = S.down <= 0 && (S.fuel > 0 || state !== 'playing'); shift -= dt; if (v > GEARS[gear] && gear < 5) { gear++; shift = 0.09; } else if (gear > 1 && v < GEARS[gear - 1] - 1.5) gear--;
  revs = !riding ? 0 : me.ground ? 0.2 + 0.72 * clamp((v - GEARS[gear - 1] * 0.55) / (Math.min(36, GEARS[gear]) - GEARS[gear - 1] * 0.55), 0, 1) * (0.55 + 0.45 * me.gas) : lerp(0.3, 1 - 0.07 * (Math.floor(fxTime * 22) % 2), me.gas); rpm = damp(rpm, revs, revs > rpm ? 13 : 8, dt);
  let near = null; for (const r of rivals) { const d = Math.hypot(r.b.x - me.x, 4); if (r.down <= 0 && d < 34 && (!near || d < near.d)) near = { d, near: (1 - d / 34) ** 1.4, pan: side(r.b.x), rpm: 0.35 + 0.5 * clamp((r.b.vx % 8) / 8, 0, 1) + (r.b.ground ? 0 : 0.2) }; }
  snd.tick({ on: !_muted && !document.hidden && state !== 'paused' && state !== 'help', state, land: LK, rpm, load: me.gas * (riding ? 1 : 0) * (shift > 0 ? 0.2 : 1), v: me.speed, ground: me.ground, boost: me.boost > 0, low: state === 'playing' && S.fuel < 6 && S.fuel > 0, slow: state === 'playing' ? slow : 1, other: near, cheer: LK === 'stadium' ? 0.35 + shared.uCheer.value * 0.35 : Math.max(0, shared.uCheer.value - 0.6) * 0.5 });
}

// --- a race -------------------------------------------------------------------------------------
const NAMES = ['RED', 'CYAN', 'PINK'], GRID = [[5, -2.1, 0.84], [2.6, -3.9, 0.91], [8, -3.9, 0.98]];
let S = null, me = null, rider = null, rivals = [], banner = 0, told = {}, overAt = 0, slow = 1, slowTo = 1, pick_ = clamp(saved.get('track', 0), 0, TRACKS.length), fxWait = 0, fade = 0;
let bests = saved.get('bests', {}), styles = saved.get('styles', {});   // per track: best time (or distance), and most style
const SURPRISE = () => ({ name: 'SURPRISE ME', land: Object.keys(LANDS)[Math.floor(random() * 6)], seed: Math.floor(random() * 1e6), gates: 0, mix: 'ttddbbccrwhs33oug', hard: 0.15, when: random() < 0.5 ? 0 : 1 });
const medal = (s, t) => (!s.gates || !t ? 0 : [3, 2, 1].find(m => t <= s.gold * MEDAL_AT[m]) ?? 0);
const MEDALS = ['', 'BRONZE', 'SILVER', 'GOLD'], clock = t => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0')}`;
formatScore = v => (spec.gates ? clock(v) : `${Math.floor(v).toLocaleString()} m`);

function build() {
  renderer.shadowMap.type = THREE.PCFShadowMap; sun.shadow.mapSize.set(1536, 1536); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.035; Object.assign(sun.shadow.camera, { left: -34, right: 44, top: 30, bottom: -26, near: 1, far: 140 }); scene.add(sun.target);
  fill = new THREE.DirectionalLight('#ffffff', 1); fill.position.set(-0.45, 0.5, 1); scene.add(fill); scene.traverse(o => { if (o.isHemisphereLight) hemi = o; });
  soft = modelMaterial({ side: THREE.FrontSide }); crisp = modelMaterial({ flatShading: true }); const gloss = tags => modelMaterial({ roughness: 0.42, metalness: 0.12, envMapIntensity: 0.6 }, tags), shiny = gloss();
  // Who pays for the racing: every sticker on bike and rider. The numbers are metres on the part itself.
  const stuck = {
    body: gloss(sheet([-1.2, -0.45, 2.5, 1.2], null, [['OMARCHY', 0.25, 0.285, 0.36, INK, -0.3], ['LABZERO', -0.64, 0.225, 0.19, INK, -0.52]], 2048)),
    arm: gloss(sheet([-0.15, -0.8, 0.3, 0.9], null, [['OMARCHY', 0.0, -0.33, 0.34, PALE, Math.PI / 2]], 256)),
    fork: gloss(sheet([-0.15, -1, 0.3, 1.1], null, [['OMARCHY', 0.02, -0.7, 0.26, INK, Math.PI / 2]], 256)),
    torso: gloss(sheet([-0.3, -0.75, 0.6, 0.85], [-0.3, -0.75, 0.6, 0.85], [['ICON', -0.005, -0.2, 0.1, INK], ['OMARCHY', 0, -0.445, 0.24, INK, 0, 'back']], 1024)),
    head: gloss(sheet([-0.3, -0.25, 0.7, 0.55], [-0.3, -0.25, 0.6, 0.55], [['ICON', -0.085, -0.03, 0.07, INK], ['OMARCHY', 0, -0.035, 0.2, INK, 0, 'back']], 1024)),
    upper: gloss(sheet([-0.15, -0.35, 0.3, 0.45], null, [['ICON', 0, -0.09, 0.07, INK]], 256)), thigh: gloss(sheet([-0.15, -0.5, 0.3, 0.55], null, [['OMARCHY', 0.01, -0.2, 0.2, INK, -Math.PI / 2]], 256)),
  };
  buildGround(); buildSky(); buildEffects();
  MODELS.finish = () => MODELS.arch(INK); const arch0 = MODELS.arch; MODELS.arch = c => arch0(typeof c === 'number' ? hex(P.accent).lerp(BLACK, 0.1) : c); MODELS.person = () => personModel();
  for (const [name, text, back, front, check] of [['signFuel', 'FUEL', css(INK), css(HOT), false], ['signEnd', 'FINISH', css(INK), css(PALE), true]]) fixed[name] = new Pool(new THREE.PlaneGeometry(6.4, 1.6).rotateY(-Math.PI / 2), 6, new THREE.MeshBasicMaterial({ map: words(text, back, front, 512, 128, check), side: THREE.DoubleSide, fog: false }));
  fixed.beam = new Pool(new THREE.CylinderGeometry(1.8, 9, 26, 24, 1, true).translate(0, -13, 0), 12, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uC: { value: mix(P.blue, '#ffffff', 0.6) } }, vertexShader: 'varying vec2 vUv; varying vec3 vN, vV; void main(){ vUv = uv; vec4 p = viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.0); vV = -p.xyz; vN = mat3(viewMatrix) * mat3(instanceMatrix) * normal; gl_Position = projectionMatrix * p; }', fragmentShader: `varying vec2 vUv; varying vec3 vN, vV; uniform vec3 uC; void main(){ float edge = abs(dot(normalize(vN), normalize(vV))); gl_FragColor = vec4(uC, pow(edge, 2.2) * pow(vUv.y, 1.6) * ${DARK ? '0.2' : '0.08'}); }` })); fixed.beam.mesh.renderOrder = 6;
  const b = bikeParts(), r = riderParts(); for (const [k, n] of [['body', 4], ['wheel', 8], ['fork', 4], ['arm', 4]]) live[k] = new Pool(b[k], n, stuck[k] ?? shiny, { tint: true, shadow: true }); for (const [k, n] of [['torso', 4], ['head', 4], ['upper', 8], ['fore', 8], ['thigh', 8], ['shin', 8]]) live[k] = new Pool(r[k], n, stuck[k] ?? shiny, { tint: true, shadow: true });
  for (let i = 0; i < 3; i++) live['balloon' + i] = new Pool(MODELS.balloon(i), 3, modelMaterial({}, sheet([-3.2, 0, 6.4, 9.4], null, [[i === 1 ? 'OMARCHY' : 'ICON', 0, 6.2, i === 1 ? 4.6 : 2.5, INK]], 512)));
  live.blimp = new Pool(blimp(), 1, modelMaterial({}, sheet([-9, -4, 18, 8], null, [['OMARCHY', 0.4, 0.1, 10.5, PALE]], 1024)));
  buildComposer(); dots(); choose(0, true);
}

// Choosing a track: the whole world behind the title changes with it.
function dots() { $('dots').innerHTML = [...TRACKS, null].map((t, i) => `<i data-i="${i}"></i>`).join(''); }
function choose(step, quiet = false) {
  const n = TRACKS.length + 1; pick_ = (pick_ + step + n) % n; saved.set('track', pick_); wear(TRACKS[pick_] ?? SURPRISE()); begin(); fade = 1;
  const id = TRACKS[pick_] ? spec.name : 'SURPRISE', t = bests[id] ?? null, m = medal(spec, t); best = t; BEST_IS = spec.gates ? 'lower' : 'higher'; $('best').textContent = best === null ? '—' : formatScore(best);
  $('trackname').textContent = TRACKS[pick_] ? spec.name : 'SURPRISE ME'; $('trackinfo').textContent = TRACKS[pick_] ? `${LANDNAMES[LK]} · ${['easy', 'easy', 'fair', 'hard', 'very hard'][Math.min(4, Math.floor(spec.hard * 5.5))]} · gold ${clock(spec.gold)}${t ? ` · your best ${clock(t)}` : ''}${styles[id] ? ` · style ${styles[id].toLocaleString()}` : ''}` : `A new track every ride. How far can you get?${t ? ` · your best ${formatScore(t)}` : ''}${styles[id] ? ` · style ${styles[id].toLocaleString()}` : ''}`;
  $('trackmedal').textContent = m ? '● ' + MEDALS[m] : ''; $('trackmedal').dataset.m = m;
  [...$('dots').children].forEach((d, i) => { const s = TRACKS[i]; d.className = i === pick_ ? 'on' : ''; d.dataset.m = s ? medal(s, bests[s.name]) : 0; });
  if (!quiet) play('tick1');
}
function screenInput(code) {
  if (state === 'won' && overAt < 0.7 || state === 'over' && overAt < 0.7) return code !== 'Escape';
  if (ACTIONS.left.includes(code)) { choose(state === 'won' ? 0 : -1); show('title'); return true; } if (ACTIONS.right.includes(code)) { choose(1); show('title'); return true; }
  return false;
}
function reset() { if (state === 'won' && TRACKS[pick_]) choose(1, true); else if (!TRACKS[pick_]) wear(SURPRISE()); begin(); document.activeElement?.blur?.(); }
function begin() {
  building = null;
  for (const n of [...chunks.keys()]) dropChunk(n);
  track = new Track(seeded(spec.seed), spec); track.grow(330); me = makeBike(0, track); rider = new Rider(hex(P.accent), 0); rider.sit(me, 1); slow = slowTo = 1;
  rivals = GRID.map(([x, z, top], i) => ({ b: makeBike(x, track), rider: new Rider(TEAM[i], z), mind: { react: 0.08 + 0.04 * i, trick: 0.3, flair: 0.4, rnd: seeded(spec.seed + i) }, top: top + (spec.gates ? spec.hard * 0.07 - 0.01 : 0), name: NAMES[i], ahead: true, down: 0 }));
  S = { time: 0, fuel: 0, tank: 1, gate: 0, last: 0, down: 0, dry: 0, flips: 0, big: 0, tricks: 0, style: 0, best: 0, before: new Set(), jumps: 0, passed: 0, crashes: 0, put: 0, wheelie: 0, place: 4, mind: { react: 0.06, trick: 0.45, flair: 0.85, rnd: seeded(5) }, quiet: 0 }; S.fuel = S.tank = allowance(track.gates[0] ?? { long: 470 }, 1) + 7;
  banner = overAt = 0; told = {}; score = 0; eye.fresh = true; growWorld(0, true); $('banner')?.classList.remove('show');
}
const allowance = (g, n) => fuelFor(spec, g.long, n);

function say(text, small = '', seconds = 1.5, minor = false) { if (minor && banner > 0 && !$('banner').classList.contains('minor') && $('banner').firstChild?.textContent) return; $('banner').classList.toggle('minor', minor); $('banner').innerHTML = ''; const a = document.createElement('b'), b = document.createElement('span'); a.textContent = text; b.textContent = small; $('banner').append(a, b); $('banner').classList.add('show'); banner = seconds; }
function hint(key, text, seconds = 3.2) { if (told[key]) return; told[key] = true; say('', buttonWords(text), seconds); }
const side = x => clamp((x - me.x - 4) / 16, -1, 1);

const TRICK_KEYS = ['trick0', 'trick1', 'trick2', 'trick3', 'trick4', 'trick5'], TRICK_PADS = ['A', 'B', 'X', 'Y', 'L1', 'R1'], LETTERS = 'ZXCVBN';
const on = (key, button) => (pad.names ? pad.names[button] : key);       // the key or the button, whichever is being used
// One step of everything that moves. auto: the robot rides (behind the title, and after the finish).
function tick(dt, auto) {
  const b = me; growNeed(spec.gates ? Math.max(b.x, ...rivals.map(r => r.b.x)) : b.x);
  if (S.down > 0) { if ((S.down -= dt) <= 0) comeBack(); }
  else {
    const dry = S.fuel <= 0 && !auto, inn = auto ? think(b, track, S.mind, dt) : { gas: dry ? 0 : Math.max(trigger(7), isHeld('action') || isHeld('up') ? 1 : 0), brake: Math.max(trigger(6), isHeld('brake') ? 1 : 0), lean: steering(), trick: TRICK_KEYS.findIndex(k => isHeld(k)) };
    S.gas = inn.gas; const before = b.done.length, o = ride(b, track, inn, dt);
    if (b.done.length > before && !auto) { say(TRICKS[b.done.at(-1).i].name, '', 0.9, true); play('pose', b.done.length); shared.uCheer.value = Math.max(shared.uCheer.value, 1.2); }
    if (o.jumped) { S.jumps++; S.put = b.x; play('jump', b.speed); }
    if (o.landed && o.landed.air > 0.25 && !o.crashed) touchdown(o.landed, auto);
    if (b.wheelie > 0.9) S.wheelie = b.wheelie; else if (S.wheelie > 0.9 && b.ground) { if (!auto) { S.fuel += S.wheelie * 0.5; say('WHEELIE', `${S.wheelie.toFixed(1)} s · fuel +${(S.wheelie * 0.5).toFixed(1)}`, 1.2, true); } S.wheelie = 0; }
    if (o.crashed || o.fell) { S.crashes++; S.down = auto ? 1.6 : 1.5; S.back = o.fell ? o.fell.b + 3 : 0; rider.sit(b, 0.001); rider.fall(b, o.fell ? 0.2 : 1); b.boost = 0; S.wheelie = 0; shake = auto ? 0 : 0.7; thrown(b.x, b.y - 0.6, 0, 26, 8, b.vx * 0.4); if (o.fell && L.lava) for (let i = 0; i < 40; i++) spark(2, b.x + fxr(-1, 1), LIQUID + 1, fxr(-1, 1), fxr(-5, 5), fxr(4, 15), fxr(-5, 5), of(L.liquid), fxr(0.7, 1.6), fxr(0.1, 0.4)); play('crash', !!o.fell); if (!auto) { slow = 0.28; say(o.fell ? (L.lava ? 'HOT!' : L.sea ? 'SPLASH!' : 'TOO SHORT') : pickWord(), o.landed?.late ? 'Let go of the trick a little sooner' : o.landed && Math.abs(o.landed.tilt) > 0.6 ? (o.landed.tilt > 0 ? `Nose too high: ${on('→', 'stick right')} before you land, off the gas` : `Nose too low: ${on('←', 'stick left')} before you land`) : '', o.landed ? 1.6 : 1.1); } }
  }
  for (const r of rivals) {
    const q = r.b; if (!spec.gates && q.x > b.x + 190) { q.vx *= 1 - dt; } if (q.x > track.x - 40) continue;
    if (r.down > 0) { if ((r.down -= dt) <= 0) { const nb = makeBike(safeSpot(r.back), track); nb.vx = 13; Object.assign(q, nb); } continue; }
    q.top = r.top + clamp((b.x - q.x) * 0.0008, spec.gates ? -0.02 : -0.1, 0.06); const o = ride(q, track, think(q, track, r.mind, dt), dt);
    if (o.crashed || o.fell) { r.down = 1.7; r.back = o.fell ? o.fell.b + 3 : q.x + 2; r.rider.sit(q, 0.001); r.rider.fall(q); if (Math.abs(q.x - b.x) < 26) play('thud', side(q.x)); }
    if (o.landed && o.landed.air > 0.5 && Math.abs(q.x - b.x) < 40) thrown(q.x, q.y - 0.7, r.rider.z, 5, 4, q.vx * 0.4);
    if (!auto) { const now = q.x > b.x; if (r.ahead && !now && S.down <= 0) { S.passed++; S.fuel += 1.5; say('PASSED ' + r.name, 'fuel +1.5', 1.1, true); play('pass', 0); } r.ahead = now; if (!spec.gates && q.x < b.x - 130) { const nb = makeBike(safeSpot(b.x + 140), track); nb.vx = 20; Object.assign(q, nb); r.ahead = true; r.top = Math.min(1.02, r.top + 0.03); } }
  }
}
const pickWord = () => ['OUCH', 'WIPEOUT', 'YARD SALE', 'SUPERMAN'][Math.floor(fxr(0, 4))];
let grownTo = 0; function growNeed(x) { track.grow(x + 330); }
function safeSpot(x) { for (const g of track.gaps) if (x > g.a - 44 && x < g.b + 2) x = x > g.a ? g.b + 3 : g.a - 46; for (let i = 0; i < 60 && Math.abs(track.slope(x)) > 0.3; i++) x += 0.5; return x; }
function comeBack() { const x = safeSpot(S.back || Math.max(S.put, me.x - 14) + 2), nb = makeBike(x, track); nb.vx = 11; Object.assign(me, nb, { wheelie: 0 }); rider.sit(me, 1); S.back = 0; slowTo = slow = 1; S.safe = 1.2; }
function touchdown(l, auto) {
  const n = Math.round(Math.abs(l.turned) / TAU), hard = clamp(l.hard / 14, 0.15, 1); thrown(me.x, me.y - 0.7, 0, 6 + hard * 22, 3 + hard * 5, me.vx * 0.45); play('land', hard); if (!auto) shake = Math.max(shake, hard * 0.14);
  const tricks = l.tricks ?? [], kinds = new Set(tricks.map(k => k.i));
  if (n || tricks.length) {
    // Worth more: holding on longer, several different tricks in one jump. Worth half: the same trick as on the last jump.
    const many = Math.min(4, kinds.size + (n ? 1 : 0)), points = Math.round((n * n * 300 + tricks.reduce((sum, k) => sum + TRICKS[k.i].worth * (S.before.has(k.i) ? 0.5 : 1) + k.held * 160, 0)) * many / 10) * 10, extra = Math.min(12, points / 150);
    S.flips += n; S.big = Math.max(S.big, n); S.tricks += tricks.length; S.before = kinds; me.boost = Math.min(3.5, me.boost + 0.5 + points / 700); if (auto) return; S.style += points; S.best = Math.max(S.best, points); S.fuel += extra;
    const names = [...kinds].map(i => TRICKS[i].name); if (n) names.push(['', '', 'DOUBLE ', 'TRIPLE ', 'QUADRUPLE '][Math.min(4, n)] + (l.turned > 0 ? 'BACKFLIP' : 'FRONTFLIP'));
    say(names.join(' + '), `${points.toLocaleString()} style${many > 1 ? ` (${many} in one jump)` : ''} · fuel +${extra.toFixed(1)} · boost`, 1.8); play('trick', many); shared.uCheer.value = 1.6;
  }
  else if (!auto && l.lost > 0.08) { say('ROUGH', l.tilt > 0 ? 'nose too high' : 'nose too low', 0.9, true); }
  else if (!auto && l.air > 0.8 && Math.abs(l.tilt) < 0.1) { me.boost = Math.min(3, me.boost + 0.5); say('SMOOTH', 'boost', 0.8, true); play('smooth'); }
}
function update(step) {
  slow = damp(slow, slowTo, 1.6, step); const dt = step * slow; S.time += dt; score = spec.gates ? S.time : Math.max(0, Math.floor(me.x)); S.safe = Math.max(0, (S.safe ?? 0) - dt);
  tick(dt, false); const was = S.fuel; S.fuel = Math.max(0, Math.min(S.fuel, 60) - dt);
  if (S.time > 0.6) hint('go', `${spec.land === 'moon' ? 'Low gravity! ' : ''}Hold ${on('SPACE', 'R2')} for gas · ${on('← →', 'L2')} ${pad.names ? 'brakes · stick leans' : 'lean the bike'}`); if (track.marks.some(m => m.type === 'table' && m.x > me.x && m.x < me.x + 50)) hint('level', `In the air: ${on('→', 'stick right')} drops the nose, gas lifts it. Land level with the ground!`, 4); else if (told.level && !told.flip && S.jumps > 1 && banner <= 0 && me.ground) hint('flip', `Hold ${on('←', 'stick left')} in a big jump for a backflip`, 3); else if (told.flip && !told.trick && S.jumps > 2 && banner <= 0 && me.ground) { hint('trick', `In the air: hold ${on('X', 'B')} for a SUPERMAN, let go before you land`, 4); } else if (told.trick && S.jumps > 5 && banner <= 0 && me.ground) hint('more', `Six tricks: ${TRICK_PADS.map((k, i) => on(LETTERS[i], k)).join('  ')}`, 4); if (track.gaps.some(g => g.a > me.x && g.a < me.x + 90)) hint('gap', 'Canyon ahead! Full gas!', 2.4);
  if (was > 6 && S.fuel <= 6) play('low'); if (was > 0 && S.fuel <= 0) { say('OUT OF FUEL', 'Keep rolling! The gate still saves you', 3); play('dry'); }
  if (S.fuel <= 0) { S.dry = me.vx < 2.2 && S.down <= 0 ? S.dry + dt : 0; if (S.dry > 0.7) { stop(false); return; } }
  const g = track.gates.find(g => g.n === S.gate + 1);
  if (g && me.x > g.x) {
    S.gate = g.n; if (g.last) return stop(true);
    const next = track.gates.find(h => h.n === g.n + 1), add = allowance(next ?? { long: 470 }, g.n + 1), dry = S.fuel <= 0; S.fuel = Math.min(60, S.fuel + add); S.tank = Math.max(add, S.fuel); S.dry = 0; S.last = S.time; say(dry ? 'SAVED!' : 'FUEL', `+${add.toFixed(0)} s · gate ${g.n}${spec.gates ? ' of ' + spec.gates : ''}`, 1.6); play('gate', g.n); shared.uCheer.value = 2; for (let i = 0; i < 60; i++) spark(2, g.x + fxr(-1, 1), g.y + fxr(3, 7), fxr(-6, 5), fxr(-3, 9), fxr(-1, 7), fxr(-3, 3), SHIRTS[i % 8], fxr(0.9, 2), fxr(0.1, 0.22));
  }
  S.place = 1 + rivals.filter(r => r.b.x > me.x).length;
}
function stop(won) {
  const id = TRACKS[pick_] ? spec.name : 'SURPRISE', before = bests[id] ?? null, nth = ['', '1ST', '2ND', '3RD', '4TH'][S.place]; overAt = 0; slowTo = slow = 1;
  const tricks = S.style ? ` · ${S.style.toLocaleString()} style${S.style > (styles[id] ?? 0) ? ' (new best)' : ''}` : '', m = medal(spec, score);
  if (won) { shared.uCheer.value = 2.4; endRound(true, { title: `${nth} PLACE`, detail: `${clock(S.time)} · ${MEDALS[m] || 'no medal'}${m < 3 ? ` (${MEDALS[m + 1]} is ${clock(spec.gold * MEDAL_AT[m + 1])})` : ''}${tricks}` }); for (let i = 0; i < 200; i++) spark(2, me.x + fxr(-2, 22), me.y + fxr(3, 9), fxr(-8, 4), fxr(-3, 12), fxr(-1, 8), fxr(-3, 3), SHIRTS[i % 8], fxr(1.2, 3), fxr(0.1, 0.24)); }
  else { endRound(false, { title: 'OUT OF FUEL', detail: `${(me.x / 1000).toFixed(2)} km · ${S.gate} gate${S.gate === 1 ? '' : 's'}${tricks}` }); }
  if (won || !spec.gates) if (before === null || (spec.gates ? score < before : score > before)) { bests[id] = score; saved.set('bests', bests); }
  if (S.style > (styles[id] ?? 0)) { styles[id] = S.style; saved.set('styles', styles); }
  play(won ? 'win' : 'lose');
  $('over-next').innerHTML = won && TRACKS[pick_ + 1] ? `<span class="key">Space</span> for the next track · <span class="key">←</span> to ride this one again` : `<span class="key">Space</span> to ride again · <span class="key">←</span> <span class="key">→</span> for another track`;
  dots(); [...$('dots').children].forEach((d, i) => { const s = TRACKS[i]; d.className = i === pick_ ? 'on' : ''; d.dataset.m = s ? medal(s, bests[s.name]) : 0; });
}

// --- cameras and drawing ------------------------------------------------------------------------
const eye = { at: new THREE.Vector3(), to: new THREE.Vector3(), fresh: true, high: 0, look: 0 }, _at = new THREE.Vector3(), _to = new THREE.Vector3();
let fov = 40;
function aimCamera(dt) {
  const t = shared.uTime.value, b = S.down > 0 ? rider.j.hip : me, floorY = Math.max(track.land(me.x), me.y - 7), up = clamp((me.y - track.h(me.x) - 1) / 9, 0, 1), fast = clamp((me.vx - 14) / 22, 0, 1), title = state === 'title' || (state === 'help' && _helpFrom === 'title'), end = state === 'won' || state === 'over';
  eye.high = damp(eye.high, up, up > eye.high ? 3 : 1.4, dt); eye.look = damp(eye.look, fast, 1.2, dt); const k = eye.high;
  if (title) { _at.set(b.x - 3.4 + Math.sin(t * 0.13) * 3.5, b.y + 1.9 + Math.sin(t * 0.19) * 0.5, 9); _to.set(b.x + 3.2, b.y - 0.35, -1.5); }
  else if (end) { const a = overAt * 0.22 - 0.5; _at.set(b.x + Math.sin(a) * 8, b.y + 1.9, Math.cos(a) * 8.4); _to.set(b.x + 0.8, b.y + 0.9, 0); }
  else { _at.set(b.x - 3.6 - k * 1.7 - eye.look * 1.2, lerp(b.y, floorY, 0.25) + 2.7 + k * 1.5, 10.6 + k * 6 + eye.look * 2.6); _to.set(b.x + 4.7 + eye.look * 1.9, lerp(b.y, floorY, 0.16) + 1.25 - k * 1.2, -2.6); }
  const low = groundAt(_at.x, _at.z) + 1.1; if (_at.y < low) _at.y = low;
  if (eye.fresh) { eye.at.copy(_at); eye.to.copy(_to); eye.fresh = false; eye.x = b.x; }
  const run = b.x - eye.x; if (Math.abs(run) < 8) { eye.at.x += run; eye.to.x += run; } eye.x = b.x;
  for (const [axis, s] of [['x', 3.2], ['y', 5], ['z', 2.6]]) { eye.at[axis] = damp(eye.at[axis], _at[axis], s, dt); eye.to[axis] = damp(eye.to[axis], _to[axis], s * 1.2, dt); }
  camera.position.copy(eye.at); camera.lookAt(eye.to);
  const want = (me.boost > 0 ? 46 : 40) + k * 3 - (me.trick >= 0 ? 4.5 * me.ext : 0); fov = damp(fov, want, 3, dt); const f = clamp(2 * Math.atan(Math.tan(fov * Math.PI / 360) * Math.max(1, 1.5 / camera.aspect)) * 180 / Math.PI, 30, 88); if (Math.abs(camera.fov - f) > 0.02) { camera.fov = f; camera.updateProjectionMatrix(); sizes(); }
}
let _demo = 0, _stick = 0;
function draw(real) {
  const dt = state === 'paused' ? 0 : real; watchSpeed(); const title = state === 'title' || (state === 'help' && _helpFrom === 'title'), end = state === 'won' || state === 'over';
  // The stick also picks a track.
  const flick = Math.abs(pad.x) > 0.6 ? Math.sign(pad.x) : 0; if ((title || end && overAt > 0.7) && state !== 'help' && flick && flick !== _stick) { choose(state === 'won' && flick < 0 ? 0 : flick); show('title'); } _stick = flick;
  if (title || state === 'won') { _demo = Math.min(_demo + dt, 0.1); while (_demo > STEP) { tick(STEP, true); _demo -= STEP; } if (me.x > track.end - 120) { if (title) begin(); else if (me.x > track.end - 60) me.vx = damp(me.vx, 0, 2, dt); } }
  if (end) { overAt += dt; if (state === 'over' && S.down <= 0) { ride(me, track, { gas: 0, brake: 0.5, lean: 0 }, Math.min(dt, STEP)); } }
  const g = dt * (state === 'playing' ? slow : 1); shared.uTime.value = (shared.uTime.value + g) % 3600; fxTime += g; sparks.material.uniforms.uTime.value = fxTime; shared.uCheer.value = damp(shared.uCheer.value, 0.35, 0.7, dt);
  if (banner > 0 && (banner -= dt) <= 0) $('banner').classList.remove('show'); document.body.dataset.state = state; fade = Math.max(0, fade - real * 2.6); $('fade').style.opacity = fade;

  growWorld(me.x); if (S.down > 0) rider.tumble(g); else if (dt) rider.sit(me, g); for (const r of rivals) if (r.down > 0) r.rider.tumble(g); else if (dt) r.rider.sit(r.b, g);
  if (dt) marks(g); aimCamera(dt || 0.0001); if (refillSoon || moved()) { refillSoon = false; refill(); }
  sky.position.copy(camera.position); skyU.uShift.value = camera.position.x; liquid.position.x = Math.round(camera.position.x / 10) * 10 + 120; liquid.position.z = L.sea ? -150 : -90; motes.material.uniforms.uEye.value.copy(camera.position);
  const d = skyU.uSunDir.value, sx = Math.round(me.x * 2) / 2 + 8, sy = Math.round(track.land(me.x)); sun.target.position.set(sx, sy, -3); if (LK === 'stadium') sun.position.set(sx + 12, sy + 48, 12); else sun.position.set(sx + (d.x - 0.05) * 46, sy + 33, (d.z * 0.45 + 0.02) * 46);

  if (!(S.safe > 0 && state === 'playing' && Math.sin(S.safe * 36) > 0.35)) rider.draw(); for (const r of rivals) if (Math.abs(r.b.x - me.x) < 170) r.rider.draw();
  // The balloons hang over the land and drift with the wind. Each comes round again far outside the picture, so nothing jumps.
  if (LK === 'mesa' || LK === 'pines' && WHEN === 0) for (let i = 0; i < 6; i++) { const far = 105 + (i * 22) % 66, round = 720, ahead = i * 120 + 60 + fxTime * 1.4 - camera.position.x; live['balloon' + i % 3].put(place(camera.position.x + ahead - round * Math.floor((ahead + 200) / round), 24 + (i % 3) * 7 + (i > 2 ? 5 : 0) + Math.sin(fxTime * 0.3 + i * 2) * 1.6, -far, 0, fxTime * 0.05 + i, 0, 1.5)); }
  if (LK === 'stadium') live.blimp.put(place(camera.position.x + 34 + Math.sin(fxTime * 0.05) * 16, camera.position.y + 14 + Math.sin(fxTime * 0.4) * 0.5, -62, 0, 0.12, Math.sin(fxTime * 0.3) * 0.03));
  for (const k in live) live[k].end();
  if (sparkDirty) { for (const a of Object.values(sparks.geometry.attributes)) a.needsUpdate = true; sparkDirty = false; }
  if (state === 'playing') hud(); drawSound(dt);
}
function marks(dt) {
  // Dust and clods from every back wheel that is working.
  dustC.copy(of(L.soil)).lerp(of(L.low), 0.3).lerp(WHITE, DARK ? 0.16 : 0.4); clodC.copy(of(L.soil)).lerp(BLACK, 0.25); sparks.material.uniforms.uFall.value = G_ * 0.45;
  fxWait -= dt; if (fxWait > 0) return; fxWait = 0.016;
  for (const [b, z, gas] of [[me, 0, S.down > 0 ? 0 : me.gas], ...rivals.map(r => [r.b, r.rider.z, r.down > 0 ? 0 : 0.8])]) {
    if (Math.abs(b.x - me.x) > 60) continue; const w = b.wheels[0], y = w.y - WHEEL + 0.1;
    if (w.on && b.vx > 2) { const n = (0.35 + gas * 0.9) * clamp(b.vx / 18, 0.3, 1.2) * (LK === 'pines' ? 0.6 : 1); if (fxr() < n) spark(1, w.x - 0.2, y, z + fxr(-0.15, 0.15), b.vx * 0.35 + fxr(-1, 1), fxr(0.5, 2.2), fxr(-0.7, 0.7), dustC, fxr(0.9, 2), fxr(0.5, 1.1)); if (gas > 0.5) for (let i = 0; i < 2; i++) spark(0, w.x - 0.25, y, z + fxr(-0.08, 0.08), b.vx * 0.5 - fxr(3, 8), fxr(2, 6.5), fxr(-0.9, 0.9), clodC, fxr(0.4, 0.9), fxr(0.04, 0.13)); }
    if (b.boost > 0) for (let i = 0; i < 2; i++) { _v.set(-0.92, 0.46, 0.19).applyMatrix4((b === me ? rider : rivals.find(r => r.b === b).rider).M); spark(2, _v.x, _v.y, _v.z, b.vx * 0.55 - fxr(1, 4), b.vy * 0.4 + fxr(-0.6, 1), fxr(-0.4, 0.4), i ? HOT : hex(P.orange), fxr(0.12, 0.3), fxr(0.14, 0.34)); }
  }
}
function hud() {
  const g = track.gates.find(g => g.n === S.gate + 1), k = clamp(S.fuel / S.tank, 0, 1), low = S.fuel < 6; $('fuel').style.width = k * 100 + '%'; $('fuelbox').classList.toggle('low', low && S.fuel > 0 || S.fuel <= 0); $('fuelnum').textContent = S.fuel.toFixed(S.fuel < 10 ? 1 : 0);
  $('wave').textContent = g ? `${g.last ? 'FINISH' : 'GATE ' + g.n}  ${Math.max(0, Math.round(g.x - me.x))} m` : ''; $('speed').textContent = Math.round(Math.max(0, me.speed) * 3.6); $('boost').style.opacity = me.boost > 0 ? 1 : 0; $('style').textContent = S.style ? S.style.toLocaleString() + ' style' : ''; $('place').textContent = spec.gates ? ['', '1ST', '2ND', '3RD', '4TH'][S.place] : '';
}
function sizes() { const s = innerHeight * Math.min(devicePixelRatio, 2) * quality / (2 * Math.tan(camera.fov * Math.PI / 360)); sparks.material.uniforms.uScale.value = motes.material.uniforms.uScale.value = s; }
function resized() { const ratio = Math.min(devicePixelRatio, 2) * quality; renderer.setPixelRatio(ratio); composer?.setPixelRatio(ratio); composer?.setSize(innerWidth, innerHeight); sizes(); }
