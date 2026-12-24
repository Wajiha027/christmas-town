// The cable car: up from behind the chapel, high over the railway, to a hut on the mountain.
import * as THREE from 'three';
import { Kit, C, DROP, chip, softBox, cyl, ball, ring, snowPillow, stoneBase, planks, tube, rng } from './kit.js';
import { heightAt } from './nature.js';
import { sign } from './shops.js';
import { LOW, TOP } from './layout.js';

const dx = TOP.x - LOW.x, dz = TOP.z - LOW.z, L = Math.hypot(dx, dz), RY = Math.atan2(dx, dz), G = 1.7; // G: half the gap between the two cables
const topY = heightAt(TOP.x, TOP.z), PYLONS = [0.3, 0.62].map((u) => { const x = LOW.x + dx * u, z = LOW.z + dz * u; return { u, x, z, g: heightAt(x, z) }; });
// The line: straight from hut to pylon to pylon to hut, sagging a little between them.
const knots = [[0, 4.4], ...PYLONS.map((p) => [p.u, 0]), [1, topY + 5]];
{ // pylons are as tall as the ground under the line needs
  const clear = (a, b) => { let up = 0; for (let i = 0; i <= 30; i++) { const u = a[0] + ((b[0] - a[0]) * i) / 30, y = heightAt(LOW.x + dx * u, LOW.z + dz * u); up = Math.max(up, y + (i && i < 30 ? 6.5 : 0) - (a[1] + ((b[1] - a[1]) * i) / 30)); } return up; };
  PYLONS.forEach((p, i) => { knots[i + 1][1] = Math.max(p.g + 11, 5.2 + (topY - 0.2) * p.u); });
  for (let n = 0; n < 40; n++) for (let i = 0; i < knots.length - 1; i++) { const up = clear(knots[i], knots[i + 1]); if (up > 0.05) { if (i > 0) knots[i][1] += up * 0.6; if (i + 1 < knots.length - 1) knots[i + 1][1] += up * 0.6; } }
}
export function line(u) { let i = 0; while (i < knots.length - 2 && u > knots[i + 1][0]) i++; const a = knots[i], b = knots[i + 1], v = (u - a[0]) / (b[0] - a[0]); return a[1] + (b[1] - a[1]) * v - 4 * v * (1 - v) * (b[0] - a[0]) * 3.2; }
const place = (k, x, z, y = 0) => { k.O = new THREE.Matrix4().makeRotationY(RY).setPosition(x, y, z); return k; };

function hut(k, name, deep = 0) { // open towards +z (up the hill for the lower one)
  k.add(chip(8.4, 0.9 + deep, 7, 0.12), C.stone, { y: 0.35 - deep / 2 }); k.next(); k.add(chip(8, 0.16, 6.6, 0.05), C.wood, { y: 0.86 });
  for (const s of [-1, 1]) { k.next(); k.at({ x: s * 3.7, ry: Math.PI / 2 }, () => planks(k, 5.2, 0.24, 0.96, 5.7, C.berry)); for (const z of [-2.85, 2.85]) { k.next(); k.add(chip(0.36, 4.98, 0.36, 0.05), C.trim, { x: s * 3.7, y: 3.36, z }); } }
  k.next(); k.at({ z: -2.95 }, () => planks(k, 7, 0.24, 0.96, 5.7, C.berry)); k.add(chip(1.3, 2.3, 0.14, 0.04), '#f7faff', { y: 2.1, z: -3.12 }); k.add(chip(1.05, 2.05, 0.1, 0.03), C.teal, { y: 2.08, z: -3.17 });
  for (const s of [-1, 1]) { k.add(chip(1.15, 1.25, 0.12, 0.04), '#f7faff', { x: s * 2.1, y: 2.6, z: -3.12 }); k.add(chip(0.92, 1.02, 0.1, 0.02), C.glow, { x: s * 2.1, y: 2.6, z: -3.16, glow: 1, finished: true }); }
  k.next(); k.at({ y: 4.65, z: -3.36, ry: Math.PI }, () => sign(k, name, 5, 0.86, '#23508f'));
  k.next(); k.add(chip(8, 0.34, 0.4, 0.06), C.trim, { y: 6.05, z: 2.95 }); k.add(chip(8, 0.34, 0.4, 0.06), C.trim, { y: 6.05, z: -2.95 });
  k.next(); k.add(cyl(0.95, 0.95, 0.24, 20), C.iron, { y: 5.45, z: -0.6 }); k.add(cyl(0.18, 0.18, 1.1, 8), C.iron, { y: 5.9, z: -0.6 });
  k.next(0.2); for (const s of [-1, 1]) k.add(chip(5, 0.3, 7.6, 0.08), C.slate, { x: s * 2.25, y: 7.1, rz: -s * 0.42 });
  k.next(0.25); for (const s of [-1, 1]) k.at({ x: s * 2.3, y: 7.49, rz: -s * 0.42 }, () => k.add(snowPillow(4.7, 7.5, 0.6, 3 + s, 7), C.snow, {}));
  for (let i = 0; i < 9; i++) k.bulb(-3.8 + i * 0.95, 8.1 - Math.abs(i - 4) * 0.425 - 0.45, -4.02, i);
  k.paint();
}
export const CABLE_PARTS = [
  ['cable car station', LOW, (t0) => { const k = place(new Kit(130), LOW.x, LOW.z).begin({ t0, H: 16, gap: 0.09 }); hut(k, 'Cable Car'); return k; }],
  ['mountain hut', TOP, (t0) => { const k = new Kit(131).begin({ t0, H: topY + 20, gap: 0.09 }); k.O = new THREE.Matrix4().makeRotationY(RY + Math.PI).setPosition(TOP.x, topY - 0.2, TOP.z); hut(k, 'The Top', 9); return k; }],
  ...PYLONS.map((p, i) => ['cable car pylon ' + (i + 1), p, (t0) => {
    const k = place(new Kit(132 + i), p.x, p.z, p.g).begin({ t0, H: line(p.u) + 8, gap: 0.12, wood: false }), h = line(p.u) - p.g;
    k.add(chip(2.6, 3, 2.6, 0.12), C.stone, { y: -0.7 }); const n = Math.ceil(h / 4); for (let j = 0; j < n; j++) { k.next(); const a = (j * h) / n; k.add(cyl(0.34 - 0.1 * ((j + 1) / n), 0.34 - 0.1 * (j / n), h / n + 0.05, 10), j % 2 ? C.trim : C.berry, { y: a + h / n / 2 + 0.83 }); }
    k.next(); k.add(chip(5, 0.34, 0.5, 0.08), C.iron, { y: h + 1.02 }); for (const s of [-1, 1]) k.add(chip(0.16, 0.55, 0.3, 0.04), C.gold, { x: s * G, y: h + 0.75 }); k.add(softBox(4.6, 0.24, 0.6, 0.1), C.snow, { y: h + 1.3 }); k.add(ball(0.18, 1), '#ffd98d', { y: h + 1.7, glow: 2.4 });
    return k.paint();
  }]),
  ['cables', { x: LOW.x, z: LOW.z }, (t0) => { const k = place(new Kit(135), LOW.x, LOW.z).begin({ t0, H: 100, wood: false }); for (const s of [-1, 1]) for (let i = 0; i < knots.length - 1; i++) { const a = knots[i][0], b = knots[i + 1][0]; k.add(tube(Array.from({ length: 9 }, (_, j) => { const u = a + ((b - a) * j) / 8; return [s * G, line(u) + 0.26, u * L]; }), 0.05, 16, 4), C.iron); } return k; }],
];
function cabin() { // hangs from its hanger at y = 0
  const k = new Kit(136); k.add(chip(0.12, 1.5, 0.12, 0.03), C.iron, { y: -0.55 }); k.add(chip(0.2, 0.2, 0.9, 0.05), C.iron, { y: 0.12 });
  k.add(softBox(2, 0.9, 2.5, 0.2), '#fff', { y: -3.15, tint: 1 }); k.add(softBox(1.86, 1.1, 2.36, 0.16), '#33486b', { y: -2.3 }); k.add(softBox(2.06, 0.3, 2.56, 0.13), '#fff', { y: -1.62, tint: 1 }); k.add(softBox(1.8, 0.24, 2.3, 0.11), C.snow, { y: -1.4 });
  for (const s of [-1, 1]) { for (const z of [-1.1, -0.36, 0.36, 1.1]) k.add(chip(0.09, 1, 0.12, 0.03), C.trim, { x: s * 0.93, y: -2.3, z }); for (const x of [-0.86, 0, 0.86]) k.add(chip(0.12, 1, 0.09, 0.03), C.trim, { x, y: -2.3, z: s * 1.18 }); k.add(chip(0.05, 0.1, 2.3, 0.02), C.gold, { x: s * 1.005, y: -3.1 }); k.add(ball(0.09, 0), '#ffd98d', { x: s * 0.8, y: -1.78, z: 1.32, glow: 2.2 }); }
  k.add(ball(0.12, 1), '#ffe9bd', { y: -1.9, glow: 1.4 }); return k;
}
export function buildCable(from) {
  const group = new THREE.Group(), cars = [C.berry, C.teal].map((tint, i) => { const k = cabin(); k.m.forEach((v, j) => { if (j % 3 === 0 && v === 1) { const c = new THREE.Color(tint); k.c.splice(j, 3, c.r, c.g, c.b); k.m[j] = 0; } }); const m = k.whole(90, from + i * 0.2).mesh(); m.castShadow = false; m.frustumCulled = false; group.add(m); return m; });
  const RIDE = 34, REST = 7, A = 0.054, B = 0.946, cos = Math.cos(RY), sin = Math.sin(RY); let t = 0;
  const at = (i, time, v) => { const c = (time + i * (RIDE + REST)) % (2 * (RIDE + REST)), up = c < RIDE + REST, q = Math.min(1, (up ? c : c - RIDE - REST) / RIDE), e = q < 0.1 ? (q * q) / 0.18 : q > 0.9 ? 1 - ((1 - q) * (1 - q)) / 0.18 : (q - 0.05) / 0.9, w = up ? e : 1 - e, u = A + (B - A) * w, s = (i ? 1 : -1) * G; return v.set(LOW.x + dx * u + cos * s, line(u) + 0.12, LOW.z + dz * u - sin * s); };
  const api = { group, cars, at, reset() { t = 0; }, update(dt, now) { if (now > from + 1.4) t += dt; cars.forEach((m, i) => { at(i, t, m.position); m.rotation.set(0.03 * Math.sin(t * 0.8 + i * 2), RY, 0.02 * Math.sin(t * 0.6 + i)); }); } };
  api.update(0, 0); return api;
}
