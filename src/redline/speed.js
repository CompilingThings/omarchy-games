// --- drawing at the size this computer can keep up with ------------------------------
let composer = null, bloom = null, quality = Math.min(1, saved.get('quality', 0.75) * 1.04), _slowFrames = { n: 0, sum: 0, last: 0, skip: 90 };
function buildComposer() {
  renderer.toneMapping = THREE.NeutralToneMapping;
  if (!DARK) return;
  // Four bytes a point in place of eight: half the traffic, and nobody sees the difference.
  composer = new THREE.EffectComposer(renderer, new THREE.WebGLRenderTarget(innerWidth, innerHeight, { format: THREE.RGBFormat, type: THREE.UnsignedInt101111Type }));
  composer.addPass(new THREE.RenderPass(scene, camera));
  bloom = new THREE.UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.34, 0.5, 0.92);
  const full = bloom.setSize; bloom.setSize = function (w, h) { full.call(this, w / 2.6, h / 2.6); };
  composer.addPass(bloom);
  composer.addPass(new THREE.OutputPass());
  composer.addPass(smoothEdges());
}
const rush = { value: 0 };                                          // speed: the edges of the picture streak past
// Smooths jagged edges in the finished picture (the FXAA idea: blur along an edge, never across it).
function smoothEdges() {
  const uniforms = { tMap: { value: null }, uPixel: { value: new THREE.Vector2() }, uRush: rush };
  const quadScene = new THREE.Scene(), eye = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  quadScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms, depthTest: false, depthWrite: false, toneMapped: false,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `varying vec2 vUv; uniform sampler2D tMap; uniform vec2 uPixel; uniform float uRush;
      float l(vec3 c){ return dot(c, vec3(0.299, 0.587, 0.114)); } vec3 at(vec2 o){ return texture2D(tMap, vUv + o * uPixel).rgb; }
      // A touch more contrast and colour, and darker corners.
      vec3 grade(vec3 c){ c = mix(c, c * c * (3.0 - 2.0 * c), 0.42); c = mix(vec3(l(c)), c, 1.1); vec2 q = vUv - 0.5; return c * (1.0 - 0.55 * dot(q, q)); }
      void main(){
        vec3 m = at(vec2(0.0)); float M = l(m), a = l(at(vec2(-1.0, -1.0))), b = l(at(vec2(1.0, -1.0))), c = l(at(vec2(-1.0, 1.0))), d = l(at(vec2(1.0, 1.0)));
        float lo = min(M, min(min(a, b), min(c, d))), hi = max(M, max(max(a, b), max(c, d)));
        vec2 out_ = vUv - vec2(0.5, 0.52); float wide = smoothstep(0.16, 0.75, length(out_ * vec2(1.0, 0.8))) * uRush;
        if (wide > 0.02) { vec3 sum = m; for (int i = 1; i < 6; i++) sum += texture2D(tMap, vUv - out_ * wide * 0.085 * (float(i) - 0.5 * fract(dot(gl_FragCoord.xy, vec2(0.75, 0.47)))) / 5.0).rgb; gl_FragColor = vec4(grade(sum / 6.0), 1.0); return; }
        if (hi - lo < max(0.035, hi * 0.11)) { gl_FragColor = vec4(grade(m), 1.0); return; }
        vec2 dir = vec2(-((a + b) - (c + d)), (a + c) - (b + d));
        dir = clamp(dir / (min(abs(dir.x), abs(dir.y)) + max((a + b + c + d) * 0.03125, 0.0078)), -8.0, 8.0);
        vec3 near = 0.5 * (at(dir * -0.1667) + at(dir * 0.1667)), far = near * 0.5 + 0.25 * (at(dir * -0.5) + at(dir * 0.5)); float f = l(far);
        gl_FragColor = vec4(grade(f < lo || f > hi ? near : far), 1.0);
      }`,
  })));
  return { enabled: true, needsSwap: false, clear: false, renderToScreen: false, dispose() {},
    setSize(w, h) { uniforms.uPixel.value.set(1 / w, 1 / h); },
    render(r, write, read) { uniforms.tMap.value = read.texture; r.setRenderTarget(this.renderToScreen ? null : write); r.render(quadScene, eye); } };
}
function renderScene() { if (composer) composer.render(); else renderer.render(scene, camera); }
// Watches the true average, the stops included: a tired graphics chip looks fast for a while and then stands still.
function watchSpeed() {
  const now = performance.now(), took = now - _slowFrames.last; _slowFrames.last = now;
  if (document.hidden || took > 900 || state === 'paused') { _slowFrames.n = _slowFrames.sum = 0; return; }
  if (_slowFrames.skip-- > 0) return;
  _slowFrames.sum += took; if (++_slowFrames.n < 75 && _slowFrames.sum < 2000) return;
  const mean = _slowFrames.sum / _slowFrames.n; _slowFrames.n = _slowFrames.sum = 0;
  if (mean > 18.2 && quality > 0.5) { quality = Math.max(0.5, quality * clamp(Math.sqrt(16 / mean), 0.75, 0.95)); if (!FIXED_SEED) saved.set('quality', quality); resized(); _slowFrames.skip = 12; }
}
