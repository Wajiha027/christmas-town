// Level of detail + culling. Every repeated model exists in a full and a light version;
// each copy is drawn in one of them, or skipped when off screen. Work happens only when the camera moves.
import * as THREE from 'three';
import { instances, lod } from './kit.js';

export const detail = new THREE.Group();
export const crowds = [], models = []; // also read by scripts/check-planes.mjs
const light = (fn) => { lod.low = true; try { return fn(); } finally { lod.low = false; } };

export function crowd(makeGeo, list, dist, opt) {
  if (!list.length) return;
  const hi = instances(makeGeo(), list, opt), lo = instances(light(makeGeo), list, opt);
  hi.frustumCulled = lo.frustumCulled = false; lo.count = 0;
  hi.geometry.computeBoundingSphere();
  const b = hi.geometry.boundingSphere, r = b.radius + b.center.length() * 0.2, cy = b.center.y;
  detail.add(hi, lo);
  crowds.push({ name: opt?.name, hi, lo, dist, r, cy, n: list.length, s: list.map((o) => Math.max(o.s ?? 1, o.sx ?? 0)), m: hi.instanceMatrix.array.slice(), t: hi.geometry.attributes.iTint.array.slice(), a: hi.geometry.attributes.iAccent.array.slice(), g: hi.geometry.attributes.iGo.array.slice(), lock: null });
}

// One-off buildings: whole-mesh swap. make(smoke) returns a Kit.
export function model(make, dist, smoke, at, name) {
  const hi = make(smoke).mesh(), lo = light(() => make([]).mesh());
  lo.visible = false; lo.castShadow = false;
  for (const m of [hi, lo]) { if (at) m.position.set(at.x, 0, at.z); m.geometry.computeBoundingSphere(); }
  models.push({ name, hi, lo, dist, lock: null, c: hi.geometry.boundingSphere.center.clone().add(hi.position) });
  detail.add(hi, lo);
}

// During the opening every building keeps one level of detail from start to finish, so nothing swaps in view.
export function lockDetail(path) {
  const v = new THREE.Vector3(), near = (d, far) => path.some((q) => q.p.distanceToSquared(v) < (d * far) ** 2);
  for (const m of models) { v.copy(m.c); m.lock = near(m.dist, 0.42); }
  for (const c of crowds) c.lock = Array.from({ length: c.n }, (_, i) => { v.set(c.m[i * 16 + 12], c.m[i * 16 + 13] + c.cy, c.m[i * 16 + 14]); return near(c.dist, 0.4); });
}

const last = new THREE.Matrix4(), now = new THREE.Matrix4(), fr = new THREE.Frustum(), sp = new THREE.Sphere();
let was = '', reach = 1;
export const setReach = (k) => { reach = k; }; // how far full models reach; shorter while walking or flying, when every frame is new
// locked: use the opening's fixed levels. margin: how far outside the view things are still drawn (falling blocks, shadows).
export function updateDetail(camera, locked = false, margin = 0) {
  camera.updateMatrixWorld();
  now.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
  const mode = locked + ':' + margin + ':' + reach;
  if (now.equals(last) && mode === was) return false;
  last.copy(now); was = mode; fr.setFromProjectionMatrix(now);
  const p = camera.position;
  for (const m of models) { const near = locked ? m.lock : p.distanceTo(m.c) < m.dist * reach; m.hi.visible = near; m.lo.visible = !near; m.lo.castShadow = locked; m.hi.frustumCulled = m.lo.frustumCulled = !locked; }
  for (const c of crowds) {
    const n = [0, 0], out = [c.hi, c.lo];
    for (let i = 0; i < c.n; i++) {
      const j = i * 16, x = c.m[j + 12], y = c.m[j + 13] + c.cy * c.s[i], z = c.m[j + 14];
      sp.center.set(x, y, z); sp.radius = c.r * c.s[i] + margin;
      if (!fr.intersectsSphere(sp)) continue;
      const q = (locked ? c.lock[i] : p.distanceTo(sp.center) < c.dist * reach) ? 0 : 1, o = out[q], k = n[q]++, M = o.instanceMatrix.array, a = o.geometry.attributes, T = a.iTint.array, A = a.iAccent.array;
      for (let e = 0; e < 16; e++) M[k * 16 + e] = c.m[j + e];
      for (let e = 0; e < 3; e++) { T[k * 3 + e] = c.t[i * 3 + e]; A[k * 3 + e] = c.a[i * 3 + e]; }
      a.iGo.array[k * 2] = c.g[i * 2]; a.iGo.array[k * 2 + 1] = c.g[i * 2 + 1];
    }
    out.forEach((o, q) => {
      o.count = n[q]; o.visible = n[q] > 0;
      if (n[q]) { const a = o.geometry.attributes; o.instanceMatrix.needsUpdate = a.iTint.needsUpdate = a.iAccent.needsUpdate = a.iGo.needsUpdate = true; }
    });
  }
  return true;
}
