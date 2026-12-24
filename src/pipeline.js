// Two-layer renderer. The town itself (layer 0) plus its contact shadows is drawn only when the camera
// moves, then kept. Every frame just adds what is alive (layer 1: train, skaters, smoke, lights, snow) and the glow.
import * as THREE from 'three';
import { EffectComposer, RenderPass, EffectPass, Pass, BloomEffect, ToneMappingEffect, ToneMappingMode, VignetteEffect, SMAAEffect, SMAAPreset } from 'postprocessing';
import { N8AOPostPass } from 'n8ao';
import { ALIVE } from './alive.js';


class StaticLayer {
  constructor(renderer, scene, camera) {
    Object.assign(this, { renderer, scene, camera, w: 0, h: 0 });
    this.input = new THREE.WebGLRenderTarget(1, 1, { samples: 4, type: THREE.HalfFloatType, depthTexture: new THREE.DepthTexture(1, 1, THREE.UnsignedIntType) });
    this.output = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false });
    const ao = (this.ao = new N8AOPostPass(scene, camera, 1, 1));
    ao.renderToScreen = false; ao.autosetGamma = false; ao.autoDetectTransparency = false;
    ao.setQualityMode('Low');
    Object.assign(ao.configuration, { aoRadius: 2.6, distanceFalloff: 0.8, intensity: 2.6, halfRes: true, gammaCorrection: false, transparencyAware: false, color: new THREE.Color('#1d2f52') });
  }
  size(w, h) {
    if (w === this.w && h === this.h) return;
    this.w = w; this.h = h;
    this.input.setSize(w, h); this.output.setSize(w, h); this.ao.setSize(w, h);
    this.ao.setDepthTexture(this.input.depthTexture);
  }
  render() {
    const { renderer, camera } = this;
    camera.layers.set(0);
    renderer.setRenderTarget(this.input); renderer.clear(); renderer.render(this.scene, camera);
    this.ao.render(renderer, this.input, this.output);
  }
}

class PastePass extends Pass { // cached colour + depth, so living things are still hidden behind houses
  constructor() {
    super('PastePass'); this.needsSwap = false;
    this.fullscreenMaterial = new THREE.ShaderMaterial({
      uniforms: { c: { value: null }, c2: { value: null }, mixed: { value: 0 }, d: { value: null } }, depthTest: true, depthWrite: true, depthFunc: THREE.AlwaysDepth, toneMapped: false,
      vertexShader: 'varying vec2 u; void main(){ u = position.xy*.5+.5; gl_Position = vec4(position.xy,1.,1.); }',
      fragmentShader: 'uniform sampler2D c, c2; uniform float mixed; uniform highp sampler2D d; varying vec2 u; void main(){ gl_FragColor = vec4(mix(texture2D(c,u).rgb, texture2D(c2,u).rgb, mixed),1.); gl_FragDepth = texture2D(d,u).r; }',
    });
  }
  render(renderer, inputBuffer) { renderer.setRenderTarget(inputBuffer); renderer.render(this.scene, this.camera); }
}

export function createPipeline(renderer, scene, camera) {
  const composer = new EffectComposer(renderer, { frameBufferType: THREE.HalfFloatType });
  const paste = new PastePass(), live = new RenderPass(scene, camera);
  live.clear = false;
  const bloom = new BloomEffect({ luminanceThreshold: 1.15, luminanceSmoothing: 0.25, mipmapBlur: true, intensity: 0.75, radius: 0.62, levels: 6 });
  const edge = new VignetteEffect({ offset: 0.32, darkness: 0.32 });
  const fx = new EffectPass(camera,
    new SMAAEffect({ preset: SMAAPreset.MEDIUM }),
    bloom,
    new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }),
    edge);
  [paste, live, fx].forEach((p) => composer.addPass(p));

  const sharp = new StaticLayer(renderer, scene, camera), quick = new StaticLayer(renderer, scene, camera);
  const top = Math.min(devicePixelRatio, 1.25);
  const s = { live: false, stale: true, composer, sharp, quick, still: top, moving: Math.min(0.7, top), state: '' };
  // By day nothing glows. After dark the windows and bulbs get a small soft halo.
  s.setNight = (d) => { bloom.luminanceMaterial.threshold = 1.15 - 0.6 * d; bloom.intensity = 0.5 * d; edge.darkness = 0.08 + 0.26 * d; };
  const last = new THREE.Matrix4(), now = new THREE.Matrix4();
  let quiet = 0, warm = 0, W = 0, H = 0;
  const resize = (all = true) => { // always called before the frame is drawn: a resized canvas is empty until then
    if (all) { renderer.setPixelRatio(s.film ? Math.min(0.78, s.still) : s.still); composer.setSize(W, H); }
    sharp.size(Math.round(W * s.still), Math.round(H * s.still)); quick.size(Math.round(W * s.moving), Math.round(H * s.moving));
  };
  // While the opening plays the canvas is a little smaller; it returns to full sharpness when the camera has settled.
  s.setFilm = (on) => { if (on !== s.film) { s.film = on; resize(); } };
  // Walking and riding redraw the whole town every frame, so edges are smoothed with two samples instead of four.
  s.setLight = (on) => { const n = on ? 2 : 4; if (quick.input.samples !== n) { quick.input.samples = n; quick.input.dispose(); s.stale = true; } };
  s.setSize = (w, h) => { W = w; H = h; resize(); quiet = 0; last.identity(); };

  // Watch frame times; trade resolution for smoothness, separately for moving and resting views.
  const meter = { moving: [0, 0], still: [0, 0] }, tried = {}, locked = {};
  s.watch = (raw) => {
    if (raw > 0.2 || document.hidden || warm < 30) return;
    const m = meter[s.state]; if (!m) return;
    m[0]++; m[1] += raw;
    if (m[1] < 0.7) return;
    const fps = m[0] / m[1], key = s.state, min = key === 'moving' ? 0.55 : 0.85; m[0] = m[1] = 0;
    s[key + 'Fps'] = Math.round(fps);
    if (locked[key]) return;
    const was = tried[key], set = (v) => { s[key] = v; resize(key === 'still'); quiet = 0; };
    // a drop that bought nothing means the display itself is capped (battery saver): put the sharpness back
    if (was && fps < was.fps * 1.04) { locked[key] = true; set(was.ratio); return; }
    if (fps < (key === 'moving' ? 32 : 45) && s[key] > min) { tried[key] = { fps, ratio: s[key] }; set(Math.max(min, s[key] - 0.15)); }
  };

  const same = (a, b) => a.elements.every((v, i) => Math.abs(v - b.elements[i]) < 2e-4 * Math.max(1, Math.abs(v)));
  s.render = (dt) => {
    camera.updateMatrixWorld(); now.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    const moved = !same(now, last); if (moved) last.copy(now);
    quiet = moved ? 0 : quiet + 1; warm++;
    let layer = sharp;
    if (s.live) { layer = quick; quick.render(); quiet = 0; s.state = 'moving'; } // the opening: everything may move, so draw it all
    else if (quiet < 4) { layer = quick; if (moved || s.stale) quick.render(); s.stale = false; s.state = 'moving'; }
    else { if (quiet === 4 || s.stale) sharp.render(); else s.state = 'still'; s.stale = false; }
    const u = paste.fullscreenMaterial.uniforms; // coming to rest, the sharp picture fades in over the quick one
    u.c.value = quick.output.texture; u.c2.value = sharp.output.texture; u.mixed.value = layer === quick ? 0 : Math.min(1, (quiet - 3) / 14);
    u.d.value = layer.input.depthTexture;
    camera.layers.set(ALIVE);
    composer.render(dt);
    camera.layers.set(0);
  };
  s.ready = () => warm >= 4;
  return s;
}
