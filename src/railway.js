// Railway loop with a small steam train.
import * as THREE from 'three';
import { Kit, C, chip, softBox, cyl, orb, ball, ring, lathe, tube, snowPillow, instances, wreath, lantern } from './kit.js';

import { WHEN } from './opening.js';
const UP = new THREE.Vector3(0, 1, 0), sg = (v, e) => Math.sign(v) * Math.pow(Math.abs(v), e);
export const track = new THREE.CatmullRomCurve3(Array.from({ length: 64 }, (_, i) => {
  const a = (i / 64) * Math.PI * 2, w = 1 + 0.012 * Math.sin(a * 3 + 1);
  return new THREE.Vector3(sg(Math.cos(a), 0.84) * 100 * w, 0, 1 + sg(Math.sin(a), 0.84) * 95 * w);
}), true);
track.arcLengthDivisions = 1200;
export const TRACK_LEN = track.getLength();
export const pose = (s) => { const u = (((s / TRACK_LEN) % 1) + 1) % 1, p = track.getPointAt(u), t = track.getTangentAt(u); return { x: p.x, z: p.z, ry: Math.atan2(t.x, t.z) }; };

export function buildTrack() {
  const g = new THREE.Group(), k = new Kit(120), N = 420;
  const ribbon = (prof, color) => { // sweep a cross-section round the loop
    const pos = [], idx = [], m = prof.length;
    for (let i = 0; i < N; i++) { const q = pose((i / N) * TRACK_LEN), nx = Math.cos(q.ry), nz = -Math.sin(q.ry); prof.forEach(([o, y]) => pos.push(q.x + nx * o, y, q.z + nz * o)); }
    for (let i = 0; i < N; i++) for (let j = 0; j < m - 1; j++) { const a = i * m + j, b = ((i + 1) % N) * m + j; idx.push(a, b, a + 1, a + 1, b, b + 1); }
    const h = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); h.setIndex(idx); h.computeVertexNormals(); k.add(h, color);
  };
  ribbon([[-2.9, 0], [-2.1, 0.32], [-1.7, 0.36], [1.7, 0.36], [2.1, 0.32], [2.9, 0]], '#dfe8f4');
  ribbon([[-1.45, 0.36], [-1.2, 0.42], [1.2, 0.42], [1.45, 0.36]], '#8b99ae');
  for (const s of [-0.75, 0.75]) ribbon([[s - 0.075, 0.5], [s - 0.065, 0.68], [s + 0.065, 0.68], [s + 0.075, 0.5]], '#5b6880');
  g.add(k.mesh());
  const t = new Kit(121); t.add(chip(2.5, 0.18, 0.42, 0.05), '#5d4034', { y: 0.47 });
  const n = Math.round(TRACK_LEN / 1.15);
  g.add(instances(t.geo(), Array.from({ length: n }, (_, i) => pose((i / n) * TRACK_LEN)), { cast: false }));
  return g;
}

const wheel = (k, x, y, z, r) => { k.add(cyl(r, r, 0.14, 14), C.berry, { x, y, z, rz: Math.PI / 2 }); k.add(ring(r, 0.05, 5, 14), C.iron, { x, y, z, ry: Math.PI / 2 }); k.add(cyl(r * 0.28, r * 0.28, 0.2, 8), C.gold, { x, y, z, rz: Math.PI / 2 }); };

function engine() {
  const k = new Kit(122), g = '#1f6a4c';
  k.add(softBox(2.1, 0.4, 7, 0.12), C.berry, { y: 1.25 });
  k.add(cyl(0.95, 0.95, 4.2, 18), g, { rx: Math.PI / 2, y: 2.4, z: 0.9 });
  for (const z of [-0.8, 0.6, 2, 2.9]) k.add(ring(0.96, 0.06, 5, 20), C.gold, { y: 2.4, z });
  k.add(lathe([[0, 0.28], [0.5, 0.24], [0.86, 0.08], [0.98, 0]], 18), C.iron, { rx: Math.PI / 2, y: 2.4, z: 3 }); k.at({ y: 2.35, z: 3.32 }, () => wreath(k, 0.5));
  k.add(lathe([[0.3, 0], [0.32, 0.7], [0.62, 1.15], [0.66, 1.3], [0.45, 1.3], [0.4, 1.1]], 14), C.iron, { y: 3.2, z: 2.3 }); k.add(ring(0.62, 0.06, 5, 16), C.gold, { y: 4.42, z: 2.3, rx: Math.PI / 2 });
  k.add(lathe([[0.42, 0], [0.42, 0.4], [0.28, 0.65], [0, 0.72]], 12), C.gold, { y: 3.25, z: 0.6 });
  k.add(softBox(2.3, 2.5, 2.1, 0.16), g, { y: 2.6, z: -2.2 });
  for (const s of [-1, 1]) { k.add(chip(0.06, 0.95, 1.2, 0.02), C.glow, { x: s * 1.15, y: 3.05, z: -2.2, glow: 1 }); for (const q of [-0.68, 0.68]) k.add(chip(0.12, 1.1, 0.12, 0.03), C.trim, { x: s * 1.16, y: 3.05, z: -2.2 + q }); for (const q of [-0.53, 0.53]) k.add(chip(0.12, 0.12, 1.4, 0.03), C.trim, { x: s * 1.16, y: 3.05 + q, z: -2.2 }); }
  k.add(softBox(2.75, 0.22, 2.8, 0.1), C.berry, { y: 3.95, z: -2.2 }); k.add(snowPillow(2.6, 2.7, 0.42, 3), C.snow, { y: 4.22, z: -2.2 }); k.add(softBox(1.1, 0.2, 2.6, 0.09), C.snow, { y: 3.36, z: 1.0 });
  for (const s of [-1, 1]) { for (const z of [-1.6, 0, 1.6]) wheel(k, s * 0.82, 1.14, z, 0.6); wheel(k, s * 0.82, 0.96, 2.95, 0.36); k.add(chip(0.1, 0.13, 3.4, 0.04), '#c9d4e4', { x: s * 0.96, y: 1.05, z: 0 }); k.add(cyl(0.2, 0.2, 0.2, 10), C.gold, { x: s * 0.75, y: 1.4, z: 3.55, rx: Math.PI / 2 }); }
  k.add(cyl(0.24, 0.24, 0.25, 12), '#ffeab8', { rx: Math.PI / 2, y: 3.45, z: 3.05, glow: 2.4 });
  for (let i = -3; i <= 3; i++) k.add(chip(0.12, 0.75, 0.12, 0.04), C.berry, { x: i * 0.3, y: 0.95, z: 3.85 - Math.abs(i) * 0.12, rx: -0.5 });
  k.add(chip(2.2, 0.22, 0.22, 0.06), C.berry, { y: 1.3, z: 3.6 });
  return k;
}
function tender() {
  const k = new Kit(144); k.add(softBox(2.2, 1.5, 3.4, 0.16), '#1f6a4c', { y: 2.05 }); k.add(chip(2.3, 0.16, 3.5, 0.05), C.gold, { y: 2.75 });
  for (let i = 0; i < 26; i++) k.add(ball(0.26 + k.r() * 0.16, 0), '#2f3645', { x: (k.r() - 0.5) * 1.6, y: 2.85 + k.r() * 0.2, z: (k.r() - 0.5) * 2.8, ry: k.r() * 6 });
  for (const s of [-1, 1]) for (const z of [-1, 1]) wheel(k, s * 0.82, 1.02, z, 0.42);
  return k;
}
function coach() {
  const k = new Kit(124);
  k.add(softBox(2.4, 1.25, 7.6, 0.14), '#fff', { y: 1.85, tint: 1 }); k.add(softBox(2.36, 1.35, 7.5, 0.14), '#f4f7fd', { y: 2.95 }); k.add(chip(2.46, 0.1, 7.64, 0.04), C.gold, { y: 2.42 });
  for (const s of [-1, 1]) {
    for (let i = 0; i < 6; i++) { const z = -2.9 + i * 1.16; k.add(chip(0.06, 0.8, 0.8, 0.02), C.glow, { x: s * 1.19, y: 2.95, z, glow: 1.05 }); k.add(chip(0.1, 0.12, 0.98, 0.03), '#fff', { x: s * 1.21, y: 3.42, z, tint: 1 }); k.add(chip(0.1, 0.12, 0.98, 0.03), '#fff', { x: s * 1.21, y: 2.5, z, tint: 1 }); }
    for (let i = 0; i < 7; i++) k.add(chip(0.1, 1, 0.16, 0.03), '#fff', { x: s * 1.21, y: 2.95, z: -3.48 + i * 1.16, tint: 1 });
    for (const z of [-2.7, -1.8, 1.8, 2.7]) wheel(k, s * 0.82, 1.02, z, 0.4);
    for (let i = 0; i < 13; i++) k.bulb(s * 1.3, 3.55, -3.6 + i * 0.6, i, 0.085);
  }
  k.add(softBox(2.7, 0.24, 7.9, 0.11), C.slate, { y: 3.72 }); k.add(snowPillow(2.6, 7.8, 0.46, 8, 8), C.snow, { y: 3.98 }); k.add(chip(1.4, 0.3, 7.8, 0.1), C.iron, { y: 1.15 }); k.add(chip(0.24, 0.16, 8.44, 0.05), C.iron, { y: 1.15 });
  return k;
}

export function buildTrain() {
  const group = new THREE.Group(), e = engine().whole(16, WHEN.train).mesh(), t = tender().whole(16, WHEN.train + 0.25).mesh();
  const tints = [C.berry, '#1f6a4c', '#23508f', C.berry, '#c98a14'];
  const cars = instances(coach().whole(16).geo(), tints.map((tint, i) => ({ tint, start: WHEN.train + 0.5 + i * 0.25 })), {}); cars.frustumCulled = false;
  group.add(e, t, cars);
  [e, t, cars].forEach((m) => (m.castShadow = false));
  const M = new THREE.Matrix4(), chimneyPos = new THREE.Vector3();
  let s = 560;
  const place = (o, d) => { const q = pose(d); o.position.set(q.x, 0.02, q.z); o.rotation.y = q.ry; };
  return { group, chimneyPos, head: () => pose(s), ahead: (d) => pose(s + d), reset() { s = 560; }, update(dt, now) {
    s += dt * 7 * THREE.MathUtils.smoothstep(now, WHEN.train + 2.6, WHEN.train + 6);
    place(e, s); place(t, s - 5.9);
    tints.forEach((_, i) => { const a = pose(s - 12.2 - i * 8.6); M.makeRotationY(a.ry).setPosition(a.x, 0.02, a.z); cars.setMatrixAt(i, M); });
    cars.instanceMatrix.needsUpdate = true;
    const q = pose(s + 2.3); chimneyPos.set(q.x, 4.6, q.z);
  } };
}

// Platform sits just inside the loop on the near side
export const STATION = (() => {
  let best = null;
  for (let s = 0; s < TRACK_LEN; s += 0.5) { const q = pose(s); if (q.z > 0 && (!best || Math.abs(q.x + 36) < Math.abs(best.x + 36))) best = q; }
  const ry = best.ry + (Math.cos(best.ry - Math.PI / 2) > 0 ? -Math.PI / 2 : Math.PI / 2); // front (+z) faces the rails
  return { x: best.x - Math.sin(ry) * 4.7, z: best.z - Math.cos(ry) * 4.7, ry };
})();
