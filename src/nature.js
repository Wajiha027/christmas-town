// Snowfield, mountains, pine forest, sky and falling snow.
import * as THREE from 'three';
import { Kit, C, lod, rng, mat, loft, cyl, wob, uTime } from './kit.js';
import { WHEN, spread } from './opening.js';
import { SIZE, cableDistance, streetDistance, plazaDistance, inShops, RESERVED } from './layout.js';

const TAU = Math.PI * 2, smooth = THREE.MathUtils.smoothstep;
export const FLAT = 113;

// One skirt of a pine: a drooping zigzag cone in green, with a thick snow shell on top.
export function pineTier(k, { r, h, seg = 9, snow = 0.6, green = C.pine, droop = 0.25, jag = 0.2 }) {
  const light = lod.low && seg < 13; if (light) seg = 6;
  const j = Array.from({ length: seg }, () => k.r());
  const row = (q, y, z = 0, dy = 0, off = 0) => Array.from({ length: seg }, (_, i) => {
    const a = ((i + off) / seg) * TAU, e = i % 2 ? 1 : 1 - z, rr = r * q * e * (1 + (j[i] - 0.5) * z * 0.6);
    return [Math.cos(a) * rr, y - (i % 2 ? dy : 0), Math.sin(a) * rr];
  });
  k.add(loft([row(0.05, h), row(0.55, h * 0.4), row(1, -droop * 0.35, jag, droop * 0.5), ...(light ? [] : [row(0.5, h * 0.1)])]), green);
  const s = 0.55 + snow * 0.42;
  k.add(loft([row(0.09, h + 0.08), row(0.5 * s + 0.075, h * (1 - s * 0.55) + Math.min(0.05 * r, 0.03 * r + 0.05)), row(s, h * (0.36 - s * 0.3) + 0.05 * r, jag * 1.5, droop * 0.3), row(s * 0.9, h * (0.36 - s * 0.3) - 0.05 * r, jag * 1.5, droop * 0.3)]), C.snow);
}

function pine(seed, tiers, seg, H, R, snow) {
  const k = new Kit(seed);
  k.add(cyl(0.16, 0.24, 1.2, 6, true), C.logDark, { y: 0.5 });
  for (let i = 0; i < tiers; i++) {
    const t = i / tiers;
    k.at({ y: 0.95 + (H - 1.4) * t, ry: i * 1.1, rx: (k.r() - 0.5) * 0.08 }, () => pineTier(k, { r: R * (1 - t * 0.72), h: ((H - 1) / tiers) * 1.55, seg, snow, green: i % 2 ? C.pine : C.pineDark, droop: 0.4 }));
  }
  return k.whole(16).geo();
}

// Mountain peaks: tall behind the village, lower at the sides and low in front so the view stays open.
const peaks = (() => {
  const r = rng(303), out = [];
  for (let ringNo = 0; ringNo < 3; ringNo++) for (let i = 0; i < 19; i++) {
    const a = ((i + ringNo * 0.33 + (r() - 0.5) * 0.5) / 19) * TAU, back = 0.5 - 0.5 * Math.sin(a); // sin = +z = front
    const d = 172 + ringNo * 42 + r() * 18, h = (14 + ringNo * 5 + (22 + ringNo * 15) * Math.pow(back, 1.1)) * (0.7 + r() * 0.6);
    out.push({ x: Math.cos(a) * d, z: Math.sin(a) * d, h, r: 30 + h * 0.62 + r() * 9, ph: r() * 6 });
  }
  return out;
})();
export function heightAt(x, z) {
  const d = Math.hypot(x, z), e = smooth(d, FLAT, 165);
  if (e <= 0) return 0;
  let y = e * (6 + 4 * wob(x * 0.045, z * 0.045, 1) + 1.4 * wob(x * 0.13, z * 0.13, 4)), m = 0;
  for (const p of peaks) {
    const dx = x - p.x, dz = z - p.z, q = Math.hypot(dx, dz) / p.r;
    if (q >= 1) continue;
    const a = Math.atan2(dz, dx), ridge = 1 + 0.2 * Math.sin(a * 5 + p.ph) * q + 0.1 * Math.sin(a * 11 + p.ph * 2 + q * 5) * q;
    const v = p.h * Math.pow(Math.max(0, 1 - q * ridge), 1.12);
    m = m > v ? m + v * v * 0.12 / (m + 1) : v + m * m * 0.12 / (v + 1);
  }
  return y + m * smooth(d, FLAT + 8, 160) + e * m * 0.02 * wob(x * 0.3, z * 0.3, 7);
}

function terrain() {
  const A = 300, N = 56, pos = [], col = [], idx = [], snow = new THREE.Color(C.snow), rock = new THREE.Color('#7589a8'), rock2 = new THREE.Color('#93a5c0'), c = new THREE.Color();
  for (let i = 0; i <= N; i++) { const d = FLAT - 1 + (330 - FLAT) * Math.pow(i / N, 1.05); for (let j = 0; j < A; j++) { const a = (j / A) * TAU, x = Math.cos(a) * d, z = Math.sin(a) * d; pos.push(x, heightAt(x, z), z); } }
  for (let i = 0; i < N; i++) for (let j = 0; j < A; j++) { const a = i * A + j, b = i * A + ((j + 1) % A), e = a + A, f = b + A; idx.push(a, b, e, b, f, e); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const n = g.attributes.normal;
  for (let i = 0; i < n.count; i++) { // rock shows only where it is steep
    const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2], s = smooth(0.71 - n.getY(i) + 0.1 * wob(x * 0.35, z * 0.35, 2) + 0.05 * wob(y * 0.5, x * 0.2, 5), 0, 0.12) * smooth(y, 10, 20);
    c.copy(snow).lerp(wob(x * .2, y * .4, 3) > 0 ? rock : rock2, s * 0.85); col.push(c.r, c.g, c.b);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('aMat', new THREE.Float32BufferAttribute(new Float32Array(n.count * 3), 3));
  const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.castShadow = true;
  return m;
}

export function buildNature(plots, groundTex, crowd) {
  const group = new THREE.Group(), r = rng(404);
  const disc = new THREE.Mesh(new THREE.CircleGeometry(FLAT - 1, 300), new THREE.MeshLambertMaterial({ map: groundTex }));
  const uv = disc.geometry.attributes.uv, p = disc.geometry.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / SIZE + 0.5, p.getY(i) / SIZE + 0.5);
  disc.rotation.x = -Math.PI / 2; disc.receiveShadow = true;
  const hills = terrain(); disc.renderOrder = hills.renderOrder = 1; // drawn last, so hidden ground is never shaded
  group.add(disc, hills); group.userData.disc = disc;

  // forest
  const far = [() => pine(1, 3, 8, 7.5, 2.5, 0.55), () => pine(2, 4, 8, 10, 2.8, 0.7), () => pine(3, 3, 8, 5.5, 2.1, 0.85)];
  const sect = [[], [], []], grown = [];
  let guard = 0, count = 0;
  while (count < 1500 && guard++ < 60000) {
    const a = r() * TAU, d = 109 + Math.pow(r(), 1.5) * 92, x = Math.cos(a) * d, z = Math.sin(a) * d, y = heightAt(x, z);
    if (Math.hypot(x / 107, (z - 1) / 103) < 1.02) continue;
    if (y > 17 + r() * 9 || wob(x * 0.06, z * 0.06, 9) < -0.45 - r() * 0.4 + (d > 150 ? 0.35 : 0)) continue;
    const t = (r() * 3) | 0, s = 0.75 + r() * 0.65, R = [2.5, 2.8, 2.1][t] * s; if (grown.some((o) => Math.hypot(o.x - x, o.z - z) < o.R + R)) continue; // no tree grows into another
    grown.push({ x, z, R }); sect[t].push({ x, y: y - 0.25, z, ry: r() * 6, s }); count++;
  }
  const runway = (x, z) => { const u = Math.max(-24, Math.min(16, (x - 23.1) * 0.671 + (z + 36.9) * 0.741)); return Math.hypot(23.1 + 0.671 * u - x, -36.9 + 0.741 * u - z); };
  const open = (l) => l.filter((o) => cableDistance(o.x, o.z) > 6.2 && runway(o.x, o.z) > 3.4); // room for the cable car, and for Santa to land
  sect.forEach((l, i) => crowd(far[i], open(l), 70, { name: 'forest pine ' + (i + 1) }));

  // garden pines
  const near = [() => pine(14, 5, 11, 6.4, 1.9, 0.6), () => pine(5, 4, 11, 4.4, 1.5, 0.75)], inside = [[], []];
  guard = 0;
  while (inside[0].length + inside[1].length < 190 && guard++ < 20000) {
    const a = r() * TAU, d = Math.sqrt(r()) * 95, x = Math.cos(a) * d, z = Math.sin(a) * d * 0.94;
    if (streetDistance(x, z) < 3.1 || plazaDistance(x, z) < 3 || (inShops(x, z) && z < 58)) continue;
    if (plots.some((o) => Math.hypot(o.x - x, o.z - z) < 8.6) || RESERVED.some(([b, c, q]) => Math.hypot(b - x, c - z) < q)) continue;
    if (inside.some((l) => l.some((o) => Math.hypot(o.x - x, o.z - z) < 4.7))) continue;
    inside[r() < 0.55 ? 0 : 1].push({ x, z, y: -0.1, start: spread({ x, z }, WHEN.trees, 3.6) + r() * 0.5, ry: r() * 6, s: 0.7 + r() * 0.5 });
  }
  inside.forEach((l, i) => crowd(near[i], open(l), 80, { name: 'garden pine ' + (i + 1) }));
  return group;
}

// Where lamplight falls on the snow after dark. Neutral white, so the snow stays white.
export function lightPools(disc, plots, lamps) {
  const N = 1024, k = N / SIZE, cv = document.createElement('canvas'); cv.width = cv.height = N;
  const g = cv.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, N, N); g.globalCompositeOperation = 'lighter';
  const pool = (x, z, r, a) => { const X = N / 2 + x * k, Y = N / 2 + z * k, q = g.createRadialGradient(X, Y, 0, X, Y, r * k); q.addColorStop(0, `rgba(214,226,250,${a})`); q.addColorStop(0.45, `rgba(214,226,250,${a * 0.42})`); q.addColorStop(1, 'rgba(214,226,250,0)'); g.fillStyle = q; g.fillRect(X - r * k, Y - r * k, 2 * r * k, 2 * r * k); };
  lamps.forEach((l) => pool(l.x, l.z, 7, 0.55));
  plots.forEach((p) => { pool(p.x, p.z, 10, 0.4); pool(p.x + Math.sin(p.ry) * 5, p.z + Math.cos(p.ry) * 5, 5, 0.35); });
  for (let x = -34; x <= 34; x += 8) pool(x, 42, 8, 0.5);
  pool(0, -12, 33, 0.5); pool(0, -12, 14, 0.4); for (const [x, z] of [[-16, 0.5], [15.5, -0.5], [-31, -37], [32, -37], [0, -46]]) pool(x, z, 11, 0.35);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  disc.material.emissiveMap = t; disc.material.emissive.set('#fff'); disc.material.emissiveIntensity = 0; disc.material.needsUpdate = true;
}

export const uDusk = { value: 0 };
// The moon hangs behind the mountains, near enough to be seen both from the air and from the street.
const MOON = [118, 91, -330].map((v) => v.toFixed(1));
export function sky() {
  const m = new THREE.Mesh(new THREE.SphereGeometry(900, 24, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { uDusk },
    vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.); }', // endlessly far: it never slides
    fragmentShader: `varying vec3 p; uniform float uDusk;
      const vec3 MOON = vec3(${MOON.join()});
      float blot(vec2 q, vec2 c, float r){ return smoothstep(r, r*.35, length(q-c)); }
      float star(vec3 q){ vec3 g = floor(q*140.); float r = fract(sin(dot(g, vec3(12.98,78.23,37.72)))*43758.5); return step(.991, r) * fract(r*7919.) * smoothstep(.5,.05,length(fract(q*140.)-.5)); }
      void main(){ vec3 d = normalize(p); float h = clamp(d.y*2.6+.12,0.,1.);
      vec3 c = mix(vec3(.62,.83,1.), vec3(.16,.46,.90), pow(h,.8));
      vec3 n = mix(vec3(.022,.047,.150), vec3(.004,.010,.045), pow(h,.6)) + star(d) * vec3(.9,.95,1.) * smoothstep(-.03,.05,d.y);
      vec3 m = normalize(MOON - cameraPosition), side = normalize(cross(vec3(0.,1.,0.), m)); // a full moon, with its grey seas
      vec2 q = vec2(dot(d, side), dot(d, cross(m, side))) / .021; float e = dot(d, m) > 0. ? length(q) : 9.;
      float seas = blot(q, vec2(-.3,.3), .5) + blot(q, vec2(.28,.38), .34) + blot(q, vec2(.38,-.05), .3) + blot(q, vec2(-.45,-.2), .36) + blot(q, vec2(.05,-.55), .2);
      n += vec3(.10,.15,.30) * exp(-e * .75) * step(1., e); n = mix(n, vec3(.84,.89,.97) * (1. - .3 * min(seas,1.)) * (1. - .16*e*e), smoothstep(1.04,.96,e));
      c = mix(c, n, uDusk); gl_FragColor = vec4(c,1.); }`,
  }));
  m.renderOrder = 2; m.frustumCulled = false;
  return m;
}

export function snowfall(n = 1800) {
  const p = new Float32Array(n * 3), s = new Float32Array(n), r = rng(6);
  for (let i = 0; i < n; i++) { p.set([(r() - 0.5) * 240, r() * 90, (r() - 0.5) * 240], i * 3); s[i] = r(); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('s', new THREE.BufferAttribute(s, 1));
  const m = new THREE.Points(g, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { uTime, uPx: { value: 1 } },
    vertexShader: `attribute float s; uniform float uTime, uPx; varying float a; void main(){ vec3 q = position;
      q.y = mod(q.y - uTime*(1.6+s*1.8), 90.); q.x += sin(uTime*.5+s*40.)*2.; q.z += cos(uTime*.4+s*70.)*2.;
      vec4 v = modelViewMatrix*vec4(q,1.); gl_Position = projectionMatrix*v; gl_PointSize = clamp((.16+s*.2)*1500.*uPx/-v.z, 1.2, 9.*uPx); a = .45+.45*s; }`,
    fragmentShader: 'varying float a; void main(){ float d = length(gl_PointCoord-.5); gl_FragColor = vec4(vec3(.97), a*smoothstep(.5,.2,d)); }',
  }));
  m.frustumCulled = false;
  return m;
}
