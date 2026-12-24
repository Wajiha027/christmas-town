// Little vintage cars and pick-ups with Christmas trees on the back. Each keeps to its own lane, waits its turn at junctions,
// stops for people, and hops back onto the road when somebody throws it.
import * as THREE from 'three';
import { Kit, C, PAINT, chip, softBox, cyl, ball, ring, instances, rng, deform, wreath, lod } from './kit.js';
import { WHEN } from './opening.js';
import { LANES, JUNCTIONS, inTown } from './roads.js';
import { fly } from './shade.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = (u) => u * u * (3 - 2 * u);
function chassis(k, back) { // everything a car and a pick-up share: bonnet, wings, wheels, lamps
  k.add(softBox(1.02, 0.5, 1.35, 0.17, { k: 2, nz: 2 }), '#fff', { y: 0.93, z: 1.12, tint: 1 }); k.add(softBox(0.92, 0.18, 1.1, 0.08), C.snow, { y: 1.19, z: 1.06 });
  k.add(softBox(0.8, 0.62, 0.14, 0.06), '#e6edf6', { y: 0.86, z: 1.82 }); for (let i = -3; i <= 3; i++) k.add(chip(0.035, 0.44, 0.04, 0.01), '#8593aa', { x: i * 0.09, y: 0.86, z: 1.89 }); k.add(ball(0.055, 1), C.gold, { y: 1.22, z: 1.8 });
  k.add(chip(1.3, 0.2, 3.5, 0.06), '#2c3445', { y: 0.46, z: -0.02 });
  for (const s of [-1, 1]) {
    for (const z of [1.2, back]) {
      k.add(cyl(0.38, 0.38, 0.17, 16), '#262c39', { x: s * 0.7, y: 0.385, z, rz: Math.PI / 2 }); k.add(cyl(0.2, 0.2, 0.2, 12), '#f3f6fb', { x: s * 0.71, y: 0.385, z, rz: Math.PI / 2 }); k.add(cyl(0.075, 0.075, 0.24, 8), C.gold, { x: s * 0.71, y: 0.385, z, rz: Math.PI / 2 });
      k.add(deform(new THREE.TorusGeometry(0.47, 0.135, lod.low ? 5 : 7, lod.low ? 7 : 12, Math.PI * 0.94), (v) => { v.z *= 1.25; }), '#fff', { x: s * 0.68, y: 0.39, z, ry: Math.PI / 2, tint: 2 });
    }
    k.add(softBox(0.24, 0.08, 1.75, 0.035), '#fff', { x: s * 0.7, y: 0.44, z: (1.2 + back) / 2, tint: 2 });
    k.add(cyl(0.155, 0.1, 0.22, 12), '#dfe7f2', { x: s * 0.47, y: 1.0, z: 1.72, rx: Math.PI / 2 }); k.add(cyl(0.125, 0.125, 0.05, 12), '#ffeab8', { x: s * 0.47, y: 1.0, z: 1.85, rx: Math.PI / 2, glow: 2.2 });
  }
  k.add(softBox(1.5, 0.11, 0.1, 0.045), '#dfe7f2', { y: 0.5, z: 1.97 });
}
function glass(k, w, d, y, z) { // windows all round, set just proud of the cab
  const c = '#33486b'; k.add(chip(w * 0.74, 0.34, 0.04, 0.02), c, { y, z: z + d / 2 + 0.005, rx: -0.1 }); k.add(chip(w * 0.5, 0.26, 0.04, 0.02), c, { y, z: z - d / 2 + 0.01, rx: 0.1 });
  for (const s of [-1, 1]) k.add(chip(0.04, 0.34, d * 0.32, 0.02), c, { x: s * (w / 2 - 0.018), y, z: z + d * 0.2, rz: s * 0.09 });
}
export function vintage() {
  const k = new Kit(700); chassis(k, -1.15);
  k.add(softBox(1.32, 0.62, 2.2, 0.2, { k: 2, nz: 2 }), '#fff', { y: 0.86, z: -0.55, tint: 1 });
  k.add(deform(softBox(1.3, 0.74, 1.75, 0.27, { k: 2, nz: 2 }), (v) => { if (v.y > 0) { v.x *= 0.87; v.z *= 0.84; } }), '#fff', { y: 1.39, z: -0.45, tint: 1 }); glass(k, 1.3, 1.7, 1.42, -0.45);
  for (const s of [-1, 1]) { k.add(chip(0.04, 0.34, 0.5, 0.02), '#33486b', { x: s * 0.632, y: 1.42, z: -0.86, rz: s * 0.09 }); k.add(chip(0.05, 0.05, 2.0, 0.02), '#f4f7fd', { x: s * 0.665, y: 1.09, z: -0.52 }); k.add(chip(0.05, 0.04, 0.16, 0.015), C.gold, { x: s * 0.68, y: 0.98, z: -0.5 }); k.add(cyl(0.07, 0.07, 0.05, 8), '#ff4a4a', { x: s * 0.5, y: 0.78, z: -1.67, rx: Math.PI / 2, glow: 1.5 }); }
  k.add(softBox(1.02, 0.13, 1.25, 0.06), C.snow, { y: 1.77, z: -0.46 }); k.add(cyl(0.34, 0.34, 0.16, 16), '#262c39', { y: 0.92, z: -1.73, rx: Math.PI / 2 }); k.add(cyl(0.19, 0.19, 0.2, 12), '#f3f6fb', { y: 0.92, z: -1.74, rx: Math.PI / 2 });
  k.add(softBox(1.5, 0.11, 0.1, 0.045), '#dfe7f2', { y: 0.48, z: -1.86 }); k.at({ y: 0.88, z: 1.97 }, () => wreath(k, 0.17));
  return k;
}
export function pickup() {
  const k = new Kit(701); chassis(k, -1.25);
  k.add(softBox(1.32, 0.6, 1.05, 0.18, { k: 2 }), '#fff', { y: 0.86, z: 0.05, tint: 1 }); k.add(deform(softBox(1.28, 0.74, 1.0, 0.24, { k: 2 }), (v) => { if (v.y > 0) { v.x *= 0.88; v.z *= 0.84; } }), '#fff', { y: 1.39, z: 0.03, tint: 1 }); glass(k, 1.28, 0.98, 1.42, 0.03);
  k.add(softBox(0.96, 0.13, 0.7, 0.06), C.snow, { y: 1.77, z: 0.02 });
  k.add(chip(1.34, 0.1, 1.75, 0.03), C.wood, { y: 0.72, z: -1.35 }); for (const s of [-1, 1]) { for (const y of [0.88, 1.08]) k.add(chip(0.07, 0.15, 1.72, 0.03), '#a9744a', { x: s * 0.65, y, z: -1.36 }); for (const z of [-0.66, -1.36, -2.06]) k.add(chip(0.06, 0.52, 0.09, 0.02), C.trim, { x: s * 0.705, y: 0.96, z }); k.add(cyl(0.07, 0.07, 0.05, 8), '#ff4a4a', { x: s * 0.52, y: 0.62, z: -2.24, rx: Math.PI / 2, glow: 1.5 }); }
  k.add(chip(1.22, 0.42, 0.07, 0.03), '#a9744a', { y: 0.95, z: -2.19 }); k.add(softBox(1.4, 0.11, 0.1, 0.045), '#dfe7f2', { y: 0.46, z: -2.3 });
  k.at({ y: 1.12, z: -0.62, rx: -1.45 }, () => { // the tree, trunk forward, tip over the tailboard
    k.add(cyl(0.07, 0.09, 0.4, 7), C.logDark, { y: 0.0 }); [[0.55, 0.52, 0.62], [0.95, 0.44, 0.6], [1.35, 0.35, 0.56], [1.75, 0.24, 0.52]].forEach(([y, rr, h], i) => { k.add(deform(cyl(0.02, rr, h, 9), (v) => { if (v.y < 0) { v.y += 0.05 * Math.sin(Math.atan2(v.z, v.x) * 4 + i); } }), i % 2 ? '#23694a' : '#1c5a40', { y, ry: i * 0.5 }); k.add(ring(rr * 0.62, 0.03, 4, 10), C.berry, { y: y + 0.02, rx: Math.PI / 2 }); });
    k.add(ball(0.09, 0), C.gold, { y: 2.06, glow: 1 });
  });
  k.add(softBox(0.42, 0.34, 0.4, 0.05), C.berry, { x: -0.36, y: 0.95, z: -1.9, ry: 0.3 }); k.at({ y: 0.88, z: 1.97 }, () => wreath(k, 0.17));
  return k;
}

const HALF = 2.15, KEEP = 5.3; // half a car; bumper-to-bumper spacing between two middles
export function buildTraffic(solid) {
  const r = rng(733), N = 16, all = [], order = LANES.map((l, i) => [l, i]).filter(([l]) => l.way.len > 14).sort((a, b) => ((a[1] * 7) % 36) - ((b[1] * 7) % 36));
  const colours = [...PAINT, '#f0e4cf', '#3b5f9a'];
  for (let i = 0; i < N; i++) all.push({ id: i, kind: i % 2, x: 0, y: 0.035, z: 0, ry: 0, Q: new THREE.Quaternion(), home: order[i % order.length][0], hs: 0, start: WHEN.cars + i * 0.16, tint: colours[(i * 5 + 2) % 8], accent: ['#2b3348', '#5a2430', '#23493c', '#2b3348'][i % 4], v0: 4.6 + r() * 1.2 });
  const kinds = [vintage, pickup].map((make, k) => { const list = all.filter((c) => c.kind === k); list.forEach((c, i) => (c.i = i)); const m = instances(make().whole(14).geo(), list.map((c) => ({ tint: c.tint, accent: c.accent, start: c.start })), {}); m.frustumCulled = false; m.castShadow = false; return m; });
  const group = new THREE.Group(); group.add(...kinds);
  LANES.forEach((l) => (l.list = [])); let dice = rng(5);
  function reset() {
    dice = rng(5); LANES.forEach((l) => (l.list.length = 0)); JUNCTIONS.forEach((n) => (n.busy = null));
    all.forEach((c) => { Object.assign(c, { state: 'lane', lane: c.home, s: c.home.way.len * (0.35 + (c.id % 3) * 0.12), v: 0, turn: null, from: null, granted: false, node: null, wait: 0 }); c.home.list.push(c); put(c); });
  }
  const spot = (c, s, o) => { // anywhere along the road this car is on, also just behind and just ahead of its present piece
    if (c.state === 'turn') { const w = c.turn.way; return s < 0 ? c.lane.way.at(c.lane.way.len + s, o) : s > w.len ? c.turn.to.way.at(s - w.len, o) : w.at(s, o); }
    const w = c.lane.way; return s > w.len && c.granted ? c.turn.way.at(s - w.len, o) : s < 0 && c.from ? c.from.way.at(c.from.way.len + s, o) : w.at(s, o);
  };
  const A = {}, B = {}, UP = new THREE.Vector3(0, 1, 0), M = new THREE.Matrix4(), P = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), W = new THREE.Vector3(), spin = new THREE.Quaternion();
  function put(c) { spot(c, c.s + 1.2, A); spot(c, c.s - 1.2, B); c.x = (A.x + B.x) / 2; c.z = (A.z + B.z) / 2; c.y = 0.035; c.ry = Math.atan2(A.x - B.x, A.z - B.z); c.Q.setFromAxisAngle(UP, c.ry); }
  function drop(c) { for (const l of LANES) { const i = l.list.indexOf(c); if (i >= 0) l.list.splice(i, 1); } if (c.node) { c.node.busy = null; c.node = null; } c.granted = false; c.turn = null; }
  function ahead(c) { // free road in front, in metres
    const w = c.state === 'turn' ? c.turn.to : c.lane, here = c.state === 'turn' ? c.s - c.turn.way.len : c.s; let g = 99;
    for (const o of w.list) if (o !== c && o.s > here) g = Math.min(g, o.s - here - KEEP);
    if (c.state === 'lane' && c.granted) for (const o of c.turn.to.list) g = Math.min(g, c.lane.way.len - c.s + c.turn.way.len + o.s - KEEP);
    return g;
  }
  function drive(c, dt, folk) {
    let want = c.v0, g = ahead(c); const fx = Math.sin(c.ry), fz = Math.cos(c.ry);
    for (const p of folk) { const dx = p.x - c.x, dz = p.z - c.z, f = dx * fx + dz * fz; if (f > 0.5 && f < 9 && Math.abs(dx * fz - dz * fx) < 1.3) g = Math.min(g, f - HALF - 0.9); }
    if (c.state === 'lane') {
      const left = c.lane.way.len - c.s;
      if (left < 9) {
        if (!c.turn) { const t = c.lane.turns; c.turn = t[(dice() * t.length) | 0]; }
        if (!c.granted) { const n = c.turn.node; if ((!n.busy || n.busy === c) && c.lane.list.every((o) => o.s <= c.s) && c.turn.to.list.every((o) => o.s > KEEP + 0.4)) { if (c.node && c.node !== n) c.node.busy = null; n.busy = c; c.node = n; c.granted = true; c.wait = 0; } else { g = Math.min(g, left - 0.3); if ((c.wait += dt) > 4 && n.busy !== c) { c.wait = 0; c.turn = null; } } }
        if (c.granted) want = Math.min(want, c.turn.way.len > 10.8 && Math.abs(c.turn.way.at(0).ry - c.turn.way.at(99).ry) < 0.3 ? 4.4 : 2.7 + left * 0.25);
      }
    } else want = 2.9;
    want = Math.min(want, Math.max(0, g * 1.15)); c.v = Math.max(0, c.v + clamp(want - c.v, -9 * dt, 2.2 * dt)); c.s += Math.min(c.v * dt, Math.max(0, g));
    if (c.state === 'lane' && c.s >= c.lane.way.len && c.granted) { c.s -= c.lane.way.len; c.lane.list.splice(c.lane.list.indexOf(c), 1); c.state = 'turn'; }
    if (c.state === 'turn' && c.s >= c.turn.way.len) { c.s -= c.turn.way.len; c.from = c.turn; c.lane = c.turn.to; c.lane.list.push(c); c.turn = null; c.granted = false; c.state = 'lane'; }
    if (c.state === 'lane' && c.node && !c.granted && c.s > HALF + 0.4) { c.node.busy = null; c.node = null; c.from = null; }
    put(c);
  }
  function hopBack(c) { // choose the nearest free stretch of lane and jump there, wheels down
    let best = null; for (const l of LANES) { const q = l.way.nearest(c.x, c.z); for (const s of [q.s, q.s - 6, q.s + 6]) { if (s < 3 || s > l.way.len - 3 || l.list.some((o) => Math.abs(o.s - s) < KEEP + 1.5)) continue; const p = l.way.at(s), d = Math.hypot(p.x - c.x, p.z - c.z); if (!best || d < best.d) best = { l, s, d }; } }
    if (!best) return false; c.lane = best.l; c.s = best.s; c.from = null; c.v = 0; best.l.list.push(c); c.hop = { u: 0, T: 0.75 + Math.min(1.6, best.d * 0.035), h: 1.6 + Math.min(16, best.d * 0.35), x: c.x, y: c.y, z: c.z, Q: c.Q.clone() }; c.state = 'lane'; put(c); c.hop.to = { x: c.x, z: c.z, Q: c.Q.clone(), ry: c.ry }; c.state = 'hop'; return true;
  }
  function update(dt, now, folk, shade) {
    for (const c of all) {
      if (now < c.start + 1.1 && c.state === 'lane') { put(c); } else if (c.state === 'lane' || c.state === 'turn') drive(c, dt, folk);
      else if (c.state === 'air') {
        const hit = fly(c, dt, solid, inTown); spin.setFromAxisAngle(W.copy(c.axis), c.spin * dt); c.Q.premultiply(spin);
        if (hit) { if (hit === 'roof' || -c.vy > 6) { if (hit === 'ground') { c.vy *= -0.35; c.vx *= 0.5; c.vz *= 0.5; } c.spin *= 0.6; } else { c.state = 'dazed'; c.t = 0; c.spin = 0; c.Q0 = c.Q.clone(); const e = new THREE.Euler().setFromQuaternion(c.Q, 'YXZ'); c.Q1 = new THREE.Quaternion().setFromAxisAngle(UP, e.y); } }
      } else if (c.state === 'dazed') { c.t += dt; c.Q.slerpQuaternions(c.Q0, c.Q1, ease(clamp(c.t / 0.45, 0, 1))); if (c.t > 0.9) hopBack(c);
      } else if (c.state === 'hop') { const h = c.hop, u = (h.u = Math.min(1, h.u + dt / h.T)); c.x = h.x + (h.to.x - h.x) * u; c.z = h.z + (h.to.z - h.z) * u; c.y = h.y + (0.035 - h.y) * u + h.h * 4 * u * (1 - u); c.Q.slerpQuaternions(h.Q, h.to.Q, ease(u)); c.ry = h.to.ry; if (u >= 1) { c.state = 'lane'; put(c); } }
      const up = 1 - P.set(0, 1, 0).applyQuaternion(c.Q).y; P.set(c.x, c.y + up * 0.55, c.z); kinds[c.kind].setMatrixAt(c.i, M.compose(P, c.Q, one));
      if (shade && now > c.start + 0.7) { const y = c.y > 0.3 ? solid.topAt(c.x, c.z) : 0, f = clamp(1 - (c.y - y) / 20, 0.3, 1); shade.add(c.x + 0.2, y + 0.03, c.z - 0.15, c.ry, 2.7 * f, 5.4 * f); }
    }
    kinds.forEach((m) => (m.instanceMatrix.needsUpdate = true));
  }
  reset();
  return { group, kinds, all, reset, update,
    grab(c) { drop(c); c.state = 'held'; c.v = 0; }, hold(c, x, y, z, t) { c.x = x; c.y = y; c.z = z; c.Q.setFromEuler(new THREE.Euler(0.12 * Math.sin(t * 5), c.ry, 0.14 * Math.sin(t * 6.3), 'YXZ')); },
    toss(c, v) { c.state = 'air'; c.sail = 0; c.vx = v.x; c.vy = v.y; c.vz = v.z; const h = Math.hypot(v.x, v.z); c.axis = h > 0.4 ? new THREE.Vector3(v.z / h, 0, -v.x / h) : new THREE.Vector3(1, 0, 0); c.spin = clamp(h * 0.4, 0.3, 7); } };
}
