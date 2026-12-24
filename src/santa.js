// Santa: a smooth loop over the valley with a trail of fine gold dust, a present down a chimney every so often,
// and a stop outside his workshop.
import * as THREE from 'three';
import { Kit, C, chip, softBox, cyl, orb, ball, ring, lathe, tube, present, mtx } from './kit.js';
import { sleigh } from './landmarks.js';
import { WHEN } from './opening.js';

const smooth = THREE.MathUtils.smoothstep, V = (x, y, z) => new THREE.Vector3(x, y, z);
function reindeer(k, lead) {
  const b = '#9a6a45', d = '#6d4630';
  k.add(softBox(0.62, 0.62, 1.35, 0.27, { k: 2 }), b, { y: 1.15 }); k.add(cyl(0.16, 0.25, 0.75, 8), b, { y: 1.6, z: 0.66, rx: 0.5 }); k.add(softBox(0.32, 0.32, 0.6, 0.14), b, { y: 1.98, z: 0.98, rx: 0.2 });
  k.add(ball(0.1, 1), lead ? '#ff3b3b' : '#2c2028', { y: 1.95, z: 1.31, glow: lead ? 4 : 0 }); k.add(ball(0.13, 1), '#f7faff', { y: 1.3, z: -0.7 });
  for (const s of [-1, 1]) {
    k.add(cyl(0.09, 0.055, 0.8, 6), d, { x: s * 0.19, y: 0.72, z: 0.68, rx: -0.9 }); k.add(cyl(0.09, 0.055, 0.8, 6), d, { x: s * 0.19, y: 0.72, z: -0.68, rx: 0.8 });
    k.add(tube([[s * 0.1, 2.1, 0.85], [s * 0.36, 2.45, 0.75], [s * 0.42, 2.85, 0.85]], 0.04, 8, 5), '#e3cba6'); k.add(tube([[s * 0.33, 2.42, 0.76], [s * 0.55, 2.62, 0.95]], 0.032, 4, 4), '#e3cba6'); k.add(tube([[s * 0.4, 2.65, 0.8], [s * 0.22, 2.85, 0.98]], 0.028, 4, 4), '#e3cba6');
    k.add(cyl(0.01, 0.07, 0.2, 5), b, { x: s * 0.22, y: 2.1, z: 0.8, rz: -s * 0.9 });
  }
  k.add(ring(0.33, 0.045, 5, 14), C.berry, { y: 1.2, z: 0.42, sy: 1.05 }); k.add(ball(0.07, 0), C.gold, { y: 0.88, z: 0.45 });
}
function rider(k) {
  k.add(lathe([[0, 1.36], [0.14, 1.34], [0.3, 1.18], [0.42, 0.75], [0.46, 0.35], [0, 0.3]], 12), '#c21f33'); k.add(ring(0.44, 0.07, 6, 16), '#fff', { y: 0.4, rx: Math.PI / 2 }); k.add(ring(0.42, 0.05, 5, 16), '#1d2330', { y: 0.76, rx: Math.PI / 2 }); k.add(chip(0.16, 0.13, 0.06, 0.02), C.gold, { y: 0.76, z: 0.45 });
  k.add(orb(0.24, 12, 8), C.skin, { y: 1.55 }); k.add(ball(0.22, 1), '#fff', { y: 1.42, z: 0.14, sy: 1.15, sz: 0.75 }); for (const s of [-1, 1]) k.add(ball(0.03, 0), '#1d2330', { x: s * 0.09, y: 1.61, z: 0.225 });
  k.add(ring(0.22, 0.07, 6, 14), '#fff', { y: 1.7, rx: Math.PI / 2 }); k.add(lathe([[0, 0.42], [0.1, 0.32], [0.18, 0.12], [0.22, 0], [0, 0]], 10), '#c21f33', { y: 1.72, rx: -0.25 }); k.add(ball(0.09, 1), '#fff', { y: 2.12, z: -0.12 });
  k.add(softBox(0.18, 0.62, 0.2, 0.08), '#c21f33', { x: 0.44, y: 1.5, rz: -0.5 }); k.add(ball(0.12, 1), '#fff', { x: 0.62, y: 1.84 }); // waving
  k.add(softBox(0.18, 0.6, 0.2, 0.08), '#c21f33', { x: -0.36, y: 1.02, z: 0.28, rx: -1 }); k.add(ball(0.12, 1), '#fff', { x: -0.36, y: 0.88, z: 0.56 });
}
function body() {
  const k = new Kit(720);
  k.at({ z: -4 }, () => { sleigh(k); k.at({ y: 1.05, z: 0.35 }, () => rider(k)); });
  for (const [i, z] of [0.4, 3].entries()) for (const s of [-1, 1]) k.at({ x: s * 0.7, z }, () => reindeer(k, i === 1 && s === 1));
  for (const s of [-1, 1]) k.add(tube([[s * 0.36, 1.9, -3.4], [s * 0.5, 1.55, -1.6], [s * 0.66, 1.5, 0.6], [s * 0.7, 1.52, 3.3]], 0.025, 16, 4), '#5b2f22');
  k.add(cyl(0.035, 0.035, 5.6, 5), C.gold, { y: 1.05, z: 0.2, rx: Math.PI / 2 });
  for (let i = 0; i < 9; i++) k.bulb((i % 2 ? 1 : -1) * 0.78, 1.06, -5.1 + i * 0.26, i, 0.07, 3);
  const m = k.mesh(); m.castShadow = m.receiveShadow = false; m.frustumCulled = false; return m;
}
// The loop. The landing strip lies between the square and the workshop.
const ST = V(23.1, 0.02, -36.9), DIR = V(0.671, 0, 0.741), on = (u, y) => V(ST.x + DIR.x * u, y, ST.z + DIR.z * u);
const LOOP = [on(-7, 0.02), on(-3, 0.02), on(0, 0.02), on(3, 0.02), on(7, 0.03), on(14, 1.6), on(22, 7), on(33, 14.5), V(62, 23, 18), V(58, 27, 48), V(28, 27, 66), V(-12, 26, 60), V(-44, 28, 44), V(-66, 30, 10), V(-58, 31, -26), V(-24, 30, -28), V(10, 28, 4), V(40, 30, 8), V(60, 33, -22), V(46, 35, -62), V(14, 33, -82), V(-10, 27, -76), on(-27, 14.5), on(-18, 6.2), on(-11.5, 1.2)];
export const loop = new THREE.CatmullRomCurve3(LOOP, true, 'centripetal'); loop.arcLengthDivisions = 1500;
export const LEN = loop.getLength();
const JOIN = 9; // the first flight comes in over the mountains and joins the loop at this point of the list
const joinS = (() => { let b = 1e9, s = 0; for (let i = 0; i < 1500; i++) { const d = loop.getPointAt(i / 1500).distanceTo(LOOP[JOIN]); if (d < b) { b = d; s = (i / 1500) * LEN; } } return s; })();
const inT = loop.getTangentAt(joinS / LEN), inP = loop.getPointAt(joinS / LEN);
const entry = new THREE.CatmullRomCurve3([V(-190, 88, -215), V(-105, 62, -130), V(-20, 40, -66), V(34, 30, -22), inP.clone().addScaledVector(inT, -22).add(V(0, 1, 0)), inP.clone().addScaledVector(inT, -8), inP, inP.clone().addScaledVector(inT, 6)], false, 'centripetal'); entry.arcLengthDivisions = 600;
const ELEN = (() => { let b = 1e9, s = 0; const L = entry.getLength(); for (let i = 0; i <= 600; i++) { const d = entry.getPointAt(i / 600).distanceTo(inP); if (d < b) { b = d; s = (i / 600) * L; } } return s; })(), EL = entry.getLength();
const STOP = (() => { let b = 1e9, s = 0; for (let i = 0; i < 3000; i++) { const p = loop.getPointAt(i / 3000), d = p.distanceTo(ST); if (d < b) { b = d; s = (i / 3000) * LEN; } } return s; })();

function dustCloud(n) {
  const g = new THREE.BufferGeometry(), pos = new Float32Array(n * 3), vel = new Float32Array(n * 3), born = new Float32Array(n * 2).fill(-99);
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('vel', new THREE.BufferAttribute(vel, 3)); g.setAttribute('born', new THREE.BufferAttribute(born, 2));
  const u = { uNow: { value: 0 }, uPx: { value: 900 } }, m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: u,
    vertexShader: 'attribute vec3 vel; attribute vec2 born; uniform float uNow, uPx; varying float a; void main(){ float t = uNow - born.x, k = clamp(t / born.y, 0., 1.); vec3 p = position + vel * (1. - exp(-t * 1.4)) + vec3(0., -.32 * t * t * .5, 0.); vec4 v = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * v; if (t < 0. || k >= 1.) gl_Position = vec4(0., 0., 2., 1.); float tw = .55 + .45 * sin(uNow * 9. + born.x * 91.); a = (1. - k) * tw; gl_PointSize = clamp(.17 * uPx / -v.z, 1.3, 7.) * (.7 + .5 * tw); }',
    fragmentShader: 'varying float a; void main(){ float d = length(gl_PointCoord - .5); gl_FragColor = vec4(vec3(2.6, 1.75, .62) * a * smoothstep(.5, .05, d), 1.); }' }));
  m.frustumCulled = false; let i = 0, dirty = false;
  return { mesh: m, u, add(x, y, z, vx, vy, vz, now, life) { pos.set([x, y, z], i * 3); vel.set([vx, vy, vz], i * 3); born.set([now, life], i * 2); i = (i + 1) % n; dirty = true; }, clear() { born.fill(-99); dirty = true; }, flush(now) { u.uNow.value = now; if (dirty) { for (const k of ['position', 'vel', 'born']) g.attributes[k].needsUpdate = true; dirty = false; } } };
}

export function buildSanta(chimneys) {
  const group = new THREE.Group(), sled = body(), dust = dustCloud(2600), rnd = () => Math.random() - 0.5;
  const gift = (() => { const k = new Kit(721); present(k, 0, 0, 1, C.berry, '#ffe08a', 0.0); const m = k.mesh(); m.castShadow = false; m.frustumCulled = false; m.visible = false; return m; })();
  group.add(sled, dust.mesh, gift);
  const p = V(0, 0, 0), q = V(0, 0, 0), b = V(0, 0, 0), M = new THREE.Matrix4(), st = { s: 0, v: 26, phase: 'in', rest: 0, bank: 0, yaw: null, next: 0, clock: 0, carry: 0, drop: null, size: 2, drops: 0, landings: 0 };
  const at = (s, v) => (st.phase === 'in' ? (s < ELEN ? entry.getPointAt(Math.max(0, s) / EL, v) : loop.getPointAt(((joinS + s - ELEN) / LEN) % 1, v)) : loop.getPointAt((((s / LEN) % 1) + 1) % 1, v));
  function reset() { Object.assign(st, { s: 0, v: 30, phase: 'in', rest: 0, bank: 0, yaw: null, next: 0, clock: 0, carry: 0, drop: null }); gift.visible = false; dust.clear(); }
  function update(dt, now) {
    group.visible = now > WHEN.santa; if (!group.visible) return; st.clock += dt; const was = st.s;
    if (st.phase === 'rest') { st.rest -= dt; if (st.rest <= 0) st.phase = 'go'; }
    else {
      const ahead = st.phase === 'in' ? 1e3 : (STOP - st.s + LEN) % LEN, gone = st.phase === 'in' ? 1e3 : (st.s - STOP + LEN) % LEN;
      const want = Math.min(st.phase === 'in' ? 26 : 13.5, st.phase === 'go' && gone < 60 ? 2.2 + gone * 0.24 : 99, st.phase === 'go' && gone < 60 ? 99 : Math.sqrt(0.12 + 4.4 * ahead));
      st.v += Math.max(-9 * dt, Math.min(5 * dt, want - st.v)); st.s += st.v * dt;
      if (st.phase === 'in' && st.s >= ELEN) { st.s = joinS + st.s - ELEN; st.phase = 'loop'; } else if (st.phase === 'go' && gone > 60) st.phase = 'loop';
      if (st.phase === 'loop' && ahead < 0.35) { st.s = STOP; st.v = 0; st.phase = 'rest'; st.rest = 9; st.landings++; }
      if (st.phase !== 'in') st.s %= LEN;
    }
    at(st.s, p); at(st.s + 4.6 * st.size, q); at(st.s - 5.4 * st.size, b); p.lerpVectors(b, q, 0.54); const h = Math.hypot(q.x - b.x, q.z - b.z), yaw = Math.atan2(q.x - b.x, q.z - b.z), turn = st.yaw === null ? 0 : Math.atan2(Math.sin(yaw - st.yaw), Math.cos(yaw - st.yaw)) / Math.max(dt, 1e-3); st.yaw = yaw;
    st.bank += (Math.max(-0.42, Math.min(0.42, -turn * 0.55)) - st.bank) * Math.min(1, dt * 2.5); st.size = 1.25 + 0.75 * smooth(p.y, 2, 20);
    const air = smooth(p.y, 0.3, 3); sled.position.copy(p); sled.position.y += air * 0.16 * Math.sin(st.clock * 2.1); sled.scale.setScalar(st.size); sled.rotation.set(-Math.atan2(q.y - b.y, h), yaw, st.bank, 'YXZ');
    // gold dust off the runners, spread along the way flown since the last frame
    if (st.v > 0.5 && dt > 0) { st.carry += dt * (60 + 330 * Math.min(1, st.v / 13)); sled.updateMatrixWorld(); const n = Math.floor(st.carry); st.carry -= n; for (let i = 0; i < n; i++) { b.set((i % 2 ? 1 : -1) * 0.62 + rnd() * 0.5, 0.25 + rnd() * 0.5, -5.3 - Math.random() * ((st.v * dt) / st.size)).applyMatrix4(sled.matrixWorld); dust.add(b.x, b.y, b.z, rnd() * 2.4, rnd() * 1.6, rnd() * 2.4, st.clock, 1.8 + Math.random() * 2.6); } }
    // presents
    if (st.drop) { const d = st.drop, u = Math.min(1, (d.u += dt / d.T)); gift.position.set(d.a.x + (d.c[0] - d.a.x) * u, d.a.y + (d.c[1] - 0.7 - d.a.y) * (0.25 * u + 0.75 * u * u), d.a.z + (d.c[2] - d.a.z) * u); gift.rotation.set(0.5 * Math.sin(u * 7) * (1 - u), u * 5, 0.4 * Math.sin(u * 9) * (1 - u)); gift.scale.setScalar(1.05 - 0.5 * smooth(u, 0.8, 1));
      if (dt > 0) dust.add(gift.position.x + rnd(), gift.position.y + 0.7, gift.position.z + rnd(), rnd(), rnd(), rnd(), st.clock, 1.2);
      if (u >= 1) { for (let i = 0; i < 90; i++) dust.add(d.c[0], d.c[1] + 0.1, d.c[2], rnd() * 4.5, 1.5 + Math.random() * 4, rnd() * 4.5, st.clock, 0.9 + Math.random() * 1.4); gift.visible = false; st.drop = null; st.drops++; st.next = st.clock + 5.5 + Math.random() * 3; } }
    else if (st.phase === 'loop' && p.y > 17 && st.clock > st.next && now > WHEN.santa + 6) { // a chimney that will be just ahead when it lands
      const T = 1.9; at(st.s + st.v * T * 0.75, q); let best = null; for (const c of chimneys) { const w = Math.hypot(c[0] - q.x, c[2] - q.z); if (c[1] < p.y - 8 && w < 13 && (!best || w < best.w)) best = { w, c }; }
      if (best) { b.set(0.9, 1, -4.6).applyMatrix4(sled.matrixWorld); st.drop = { a: b.clone(), c: best.c, u: 0, T }; gift.visible = true; }
    }
    dust.flush(st.clock);
  }
  sled.updateMatrixWorld(); return { group, sled, gift, dust, st, at, update, reset, STOP, LEN };
}
