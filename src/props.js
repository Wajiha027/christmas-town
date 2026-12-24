// Street furniture, gardens and smoke.
import * as THREE from 'three';
import { Kit, C, rng, PAINT, mtx, chip, softBox, cyl, orb, ball, ring, lathe, tube, snowPillow, instances, lantern, wreath, deform, wob } from './kit.js';
import { STREETS, centre, streetDistance, plazaDistance, inShops, RESERVED, PLAZA, HIGH } from './layout.js';
import { polar, RINK, CAROUSEL, STALL_ANGLES } from './landmarks.js';
import { shopX } from './shops.js';
import { PAVEMENTS } from './roads.js';
import { WHEN, spread } from './opening.js';

const M = {
  lamp() { const k = new Kit(1); k.add(lathe([[0, 0.5], [0.12, 0.5], [0.2, 0.3], [0.28, 0.1], [0.3, 0]], 8), C.iron); k.add(cyl(0.06, 0.09, 3.4, 7), C.iron, { y: 2 }); k.add(chip(0.8, 0.07, 0.07, 0.02), C.iron, { y: 3.4 }); k.at({ y: 3.95, s: 1.35 }, () => lantern(k)); k.at({ y: 2.75, z: 0.12 }, () => wreath(k, 0.27)); return k; },
  bench() { const k = new Kit(2); for (const z of [-0.18, 0.05, 0.28]) k.add(chip(1.9, 0.08, 0.2, 0.03), C.wood, { y: 0.5, z }); for (const y of [0.78, 1.02]) k.add(chip(1.9, 0.2, 0.07, 0.03), C.wood, { y, z: -0.32, rx: -0.15 }); for (const x of [-0.8, 0.8]) { k.add(chip(0.09, 0.5, 0.6, 0.03), C.iron, { x, y: 0.25 }); k.add(chip(0.08, 1.1, 0.08, 0.03), C.iron, { x, y: 0.6, z: -0.36, rx: -0.15 }); } k.add(softBox(0.9, 0.14, 0.5, 0.06), C.snow, { x: -0.45, y: 0.6, z: 0.05 }); k.add(softBox(1.9, 0.12, 0.14, 0.05), C.snow, { y: 1.17, z: -0.37 }); return k; },
  snowman() { const k = new Kit(3); k.add(orb(0.62, 12, 8), C.snow, { y: 0.5 }); k.add(orb(0.44, 12, 8), C.snow, { y: 1.28 }); k.add(orb(0.32, 12, 8), C.snow, { y: 1.88 }); k.add(cyl(0.01, 0.06, 0.4, 6), '#ef7a2b', { y: 1.88, z: 0.46, rx: Math.PI / 2 }); for (const s of [-1, 1]) { k.add(ball(0.045, 0), '#1d2330', { x: s * 0.11, y: 1.98, z: 0.29 }); k.add(tube([[s * 0.35, 1.4, 0], [s * 0.75, 1.65, 0.05], [s * 0.95, 1.95, 0.1]], 0.035, 6, 4), C.logDark); } for (const y of [1.15, 1.35]) k.add(ball(0.05, 0), '#1d2330', { y, z: 0.44 }); k.add(ring(0.31, 0.09, 6, 14), '#fff', { y: 1.63, rx: Math.PI / 2, tint: 1 }); k.add(chip(0.17, 0.6, 0.09, 0.03), '#fff', { x: 0.2, y: 1.38, z: 0.36, rz: 0.15, tint: 1 }); k.add(cyl(0.42, 0.42, 0.05, 12), C.iron, { y: 2.13 }); k.add(cyl(0.27, 0.25, 0.42, 12), C.iron, { y: 2.33 }); k.add(cyl(0.275, 0.265, 0.1, 12), '#fff', { y: 2.2, tint: 1 }); return k; },
  fence() { const k = new Kit(4); for (const y of [0.32, 0.72]) k.add(chip(2.5, 0.09, 0.07, 0.03), C.trim, { y }); for (let i = 0; i < 7; i++) { const x = -1.08 + i * 0.36; k.add(chip(0.17, 0.95, 0.09, 0.04), '#e9f0fa', { x, y: 0.5, z: 0.05 }); k.add(softBox(0.22, 0.12, 0.17, 0.05, { k: 1 }), C.snow, { x, y: 1, z: 0.05 }); } k.add(chip(0.2, 1.15, 0.2, 0.05), C.trim, { x: -1.25, y: 0.58 }); k.add(ball(0.16, 0), C.snow, { x: -1.25, y: 1.2 }); return k; },
  mailbox() { const k = new Kit(5); k.add(chip(0.12, 1.1, 0.12, 0.03), C.wood, { y: 0.55 }); k.add(softBox(0.4, 0.42, 0.65, 0.15), '#fff', { y: 1.25, tint: 1 }); k.add(chip(0.05, 0.3, 0.1, 0.02), C.gold, { x: 0.23, y: 1.42 }); k.add(softBox(0.44, 0.16, 0.7, 0.075), C.snow, { y: 1.48 }); return k; },
  bush() { const k = new Kit(6); for (const [x, y, z, r] of [[0, 0.32, 0, 0.5], [0.5, 0.26, 0.1, 0.38], [-0.48, 0.25, -0.05, 0.4]]) { k.add(ball(r, 1), C.pine, { x, y, z }); k.add(ball(r * 0.96, 1), C.snow, { x, y: y + r * 0.32, z, sy: 0.8 }); } for (let i = 0; i < 9; i++) k.bulb((k.r() - 0.5) * 1.5, 0.3 + k.r() * 0.2, 0.42, i, 0.06); return k; },
  bank() { const k = new Kit(7); k.add(deform(orb(1, 12, 7), (v) => { v.y = v.y < -0.01 ? -0.35 : v.y * 0.45 * (1 + 0.25 * wob(v.x * 2, v.z * 2, 3)); v.x *= 1.5; }), C.snow); return k; },
  sled() { const k = new Kit(8); for (const s of [-1, 1]) k.add(tube([[s * 0.26, 0.05, -0.7], [s * 0.26, 0.05, 0.5], [s * 0.26, 0.3, 0.8]], 0.035, 8, 4), C.iron); for (let i = 0; i < 4; i++) k.add(chip(0.14, 0.06, 1.3, 0.02), i % 2 ? '#fff' : '#ddd', { x: -0.24 + i * 0.16, y: 0.24, tint: 1 }); return k; },
  lounger() { // a deckchair; whoever sleeps in it comes from src/people.js
    const k = new Kit(11); for (const s of [-1, 1]) { k.add(chip(0.07, 0.07, 1.8, 0.02), C.wood, { x: s * 0.42, y: 0.42, z: 0.05, rx: 0.42 }); k.add(chip(0.07, 0.07, 1.4, 0.02), C.wood, { x: s * 0.38, y: 0.34, z: 0, rx: -0.55 }); }
    for (let i = 0; i < 5; i++) k.add(chip(0.14, 0.05, 1.7, 0.02), i % 2 ? '#fff' : '#fff', { x: -0.32 + i * 0.16, y: 0.45, z: 0.05, rx: 0.42, tint: i % 2 ? 0 : 2 });
    return k; },
  gifts() { const k = new Kit(12); [['#b3202f', '#fff', 0.7, 0, 0], ['#2f7d57', C.gold, 0.5, 0.65, 0.2], ['#3f8fd0', '#fff', 0.45, 0.1, 0.6]].forEach(([c, r, s, x, z]) => { k.add(softBox(s, s * 0.8, s, 0.05, { k: 1 }), c, { x, y: s * 0.4, z, ry: x }); k.add(chip(s * 1.03, s * 0.82, s * 0.18, 0.02), r, { x, y: s * 0.4, z, ry: x }); k.add(chip(s * 0.18, s * 0.82, s * 1.03, 0.02), r, { x, y: s * 0.4, z, ry: x }); }); return k; },
  post() { const k = new Kit(13); k.add(cyl(0.09, 0.13, 5.4, 8), C.trim, { y: 2.7 }); for (let i = 0; i < 6; i++) k.add(ring(0.12, 0.05, 4, 8), C.berry, { y: 0.6 + i * 0.85, rx: 1.2 }); k.add(ball(0.2, 1), C.gold, { y: 5.5 }); k.add(ball(0.17, 0), C.snow, { y: 5.66, sy: 0.6 }); return k; },
};
// Bulbs on a sagging wire between two points
function strand(k, a, b, sag, n) {
  k.next();
  const p = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t];
  k.add(tube([p(0), p(0.25), p(0.5), p(0.75), p(1)], 0.022, 10, 3), C.iron);
  for (let i = 1; i < n; i++) { const q = p(i / n); k.hang(q[0], q[1] - 0.12, q[2], i, 0.1); }
}

export function buildProps(plots, crowd) {
  const r = rng(500), L = Object.fromEntries(Object.keys(M).map((n) => [n, []])), wires = new Kit(501).begin({ t0: WHEN.wires, H: 14, gap: 0.04, wood: false });
  const pick = (a) => a[(r() * a.length) | 0], coats = [...PAINT, '#7a4fa0', '#dfe7f2'];
  const free = (x, z, q = 4.8) => !plots.some((o) => Math.hypot(o.x - x, o.z - z) < q) && !RESERVED.some(([a, b, c]) => Math.hypot(a - x, b - z) < c - 1);

  STREETS.forEach((s, si) => {
    const at = (t, off) => (s.dir === 'x' ? [t, centre(s, t) + off] : [centre(s, t) + off, t]);
    let side = 1;
    for (let t = s.a + 5; t < s.b; t += 13) { // lamps
      side *= -1; const [x, z] = at(t, side * (s.w / 2 + 1.05));
      if (plazaDistance(x, z) < 1 || (si === 3 && Math.abs(x) < 38) || streetDistance(x, z) < 0.8 || plots.some((p) => Math.hypot(p.x - x, p.z - z) < 6.7)) continue;
      L.lamp.push({ x, z, ry: s.dir === 'x' ? (side > 0 ? Math.PI : 0) : (-side * Math.PI) / 2 });
    }
    for (const sd of [-1, 1]) for (let t = s.a; t < s.b; t += 1.7 + r() * 1.6) { // ploughed snow
      const [x, z] = at(t, sd * (s.w / 2 + 1.55 + r() * 0.35));
      if (plazaDistance(x, z) < 1 || streetDistance(x, z) < 1.3 || (si === 3 && sd < 0 && Math.abs(x) < 37)) continue;
      if (plots.some((p) => Math.hypot(p.street[0] - x, p.street[1] - z) < 1.9 || Math.hypot(p.x - x, p.z - z) < 7)) continue;
      L.bank.push({ x, z, ry: (s.dir === 'x' ? 0 : Math.PI / 2) + (r() - 0.5) * 0.4, sx: 0.7 + r() * 0.5, sy: 0.6 + r() * 0.6, sz: 0.55 + r() * 0.3 });
    }
  });
  for (let i = 0; i < 90; i++) { const a = r() * 6.28, p = polar(a, PLAZA.r + 0.7 + r() * 0.8); if (streetDistance(p.x, p.z) > 0.9 && free(p.x, p.z, 5) && Math.abs(p.x) > 5) L.bank.push({ ...p, ry: -a + Math.PI / 2, sx: 0.8, sy: 0.8 + r() * 0.5, sz: 0.7 }); }

  plots.forEach((p, i) => { // gardens
    const w = (u, v) => ({ x: p.x + Math.cos(p.ry) * u + Math.sin(p.ry) * v, z: p.z - Math.sin(p.ry) * u + Math.cos(p.ry) * v });
    const back = p.back; // these stand further from the street
    for (const u of [-4.35, -1.85 - 0.02, 2.05, 4.55]) { if (Math.abs(u) < 2.1) continue; const q = w(u, back ? 6.4 : 5.9); if (streetDistance(q.x, q.z) > 1.05 && (back || p.type < 2 || p.type > 3)) L.fence.push({ ...q, ry: p.ry }); }
    if (i % 2 && (back || p.type < 2 || p.type > 3)) L.mailbox.push({ ...w(2, back ? 6.35 : 5.85), ry: p.ry, tint: p.tint });
    // one thing each side of the path, in front of the roof edge; log cabins and corner houses have porches there instead
    const sides = p.type === 2 || p.type === 3 || p.type === 5 ? [] : i % 2 ? [-3.15, 3.15] : [3.15, -3.15];
    sides.forEach((u, n) => {
      const at = w(u, p.type === 1 ? 5.75 : 5.62), kind = ['snowman', 'bush', 'sled', 'bush', 'lounger', 'bush', 'bush'][(i * 2 + n * 3) % 7];
      const what = p.type === 5 || (kind === 'lounger' && p.type === 1) ? 'bush' : kind;
      if (streetDistance(at.x, at.z) < 0.9 || plots.some((o) => o !== p && Math.hypot(o.x - at.x, o.z - at.z) < 9)) return;
      L[what].push({ ...at, ry: kind === 'sled' ? p.ry + 1.57 : p.ry + (kind === 'bush' ? 0 : kind === 'lounger' ? Math.sign(u) * 1.35 : (r() - 0.5) * 0.3), tint: pick(kind === 'lounger' ? coats : PAINT), accent: pick(PAINT), s: kind === 'bush' ? (p.type === 1 ? 0.6 : 0.7) : kind === 'snowman' ? 0.85 : 0.9 });
    });
  });

  // High Street: candy posts with strings of lights, benches, sleepers on the promenade
  const px = [-35.5, -19.75, -3.95, 3.95, 19.75, 35.5], zN = HIGH - 5, zS = HIGH + 5;
  px.forEach((x, i) => {
    L.post.push({ x, z: zN }, { x, z: zS }); strand(wires, [x, 5.4, zN], [x, 5.4, zS], 0.9, 15);
    if (i < 5 && i !== 2) strand(wires, [x, 5.4, zS], [px[i + 1], 5.4, zS], 1.3, Math.round((px[i + 1] - x) * 1.3));
  });
  for (let i = 0; i < 9; i++) { const x = -32 + i * 8; if (Math.abs(x) < 5) continue; L.bench.push({ x: x + 2, z: HIGH + 6.6, ry: Math.PI }); if (i % 2) L.lamp.push({ x: x - 0.5, z: HIGH + 6 }); }
  for (const x of [-29, -26.6, -17, -14.6, 9.5, 17, 19.4, 28, 30.4]) L.lounger.push({ x, z: HIGH + 9.6 + r(), ry: 0.15 + (r() - 0.5) * 0.7, tint: pick(coats), accent: pick(PAINT) });
  for (const x of [-21, 6.5, 24]) L.snowman.push({ x, z: HIGH + 9, ry: r() - 0.5, tint: pick(PAINT) });
  // Plaza: ring of posts and lights, benches, crowd
  const ringA = [12, 40, 66, 114, 140, 168, 192, 216, 237, 256, 284, 303, 324, 348].map((d) => (d * Math.PI) / 180), R = 29;
  ringA.forEach((a, i) => {
    const p = polar(a, R), n = polar(ringA[(i + 1) % ringA.length], R); L.post.push(p);
    strand(wires, [p.x, 5.4, p.z], [n.x, 5.4, n.z], 1, 14);
  });
  for (const d of [90, 196, 344]) { const a = (d * Math.PI) / 180, p = polar(a, 21.6); L.bench.push({ ...p, ry: Math.atan2(PLAZA.x - p.x, PLAZA.z - p.z) }); }
  const clear = (o, q) => PAVEMENTS.every((w) => w.nearest(o.x, o.z).d > q); // nothing juts out over a pavement
  L.fence = L.fence.filter((o) => [-1.2, 0, 1.2].every((u) => clear({ x: o.x + Math.cos(o.ry) * u, z: o.z - Math.sin(o.ry) * u }, 0.85))); L.mailbox = L.mailbox.filter((o) => clear(o, 0.95));
  tidy(L);
  arrivals(L, r);
  for (const [n2, list] of Object.entries(L)) if (list.length) crowd(() => (n2 === 'bank' ? M.bank() : M[n2]().whole(14)).geo(), list, 55, { cast: n2 !== 'bank', name: n2 });
  const wm = wires.mesh(); wm.castShadow = false;
  return { wires: wm, lamps: L.lamp, chairs: L.lounger };
}

// Nothing may share its spot: later kinds in this list give way to earlier ones.
function tidy(L) {
  const size = { post: 0.3, lamp: 0.45, bench: 1, lounger: 1.05, snowman: 0.9, sled: 0.9, bush: 0.8, mailbox: 0.35, fence: 1.2 }, kept = [...STALL_ANGLES.map((a) => ({ ...polar(a, 25.4), q: 3.1 })), { x: 0, z: -60, q: 8 }, { x: -31, z: -41, q: 7.5 }, { x: 32, z: -41, q: 7.5 }];
  L.bank = L.bank.filter((o) => !L.fence.concat(L.sled).some((f) => Math.hypot(f.x - o.x, f.z - o.z) < 2.3));
  // banks keep clear of buildings, posts and one another
  L.bank = L.bank.filter((o) => !L.post.some((f) => Math.hypot(f.x - o.x, f.z - o.z) < 1.6) && Math.hypot(o.x, o.z + 58) > 7.5 && !(o.z > 29.4 && o.z < 39.5 && [0, 1, 2, 3, 4, 5, 6, 7].some((i) => Math.abs(shopX(i) - o.x) < 5.2)));
  L.bank = L.bank.reduce((l, o) => (l.some((q) => Math.hypot(q.x - o.x, q.z - o.z) < 1.32) ? l : [...l, o]), []);
  for (const [n, q] of Object.entries(size)) L[n] = L[n].filter((o) => { const ok = kept.every((k) => Math.hypot(k.x - o.x, k.z - o.z) > q + k.q - (n === 'fence' && k.n === 'fence' ? 0.1 : 0)); if (ok) kept.push({ x: o.x, z: o.z, q, n }); return ok; });
}

// When each thing turns up. Everything comes down whole.
function arrivals(L, r) { for (const [n, list] of Object.entries(L)) if (n !== 'bank') list.forEach((o) => { o.start = spread(o, WHEN.props, 3.2) + r() * 0.4; }); }
// ---- Things that move ----------------------------------------------------------
export function buildSmoke(sources, train) {
  const per = 6, chim = sources.length * per, puffs = 22, g = ball(1, 1);
  const mesh = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ color: '#e6edf7', roughness: 1, transparent: true, opacity: 0.62, depthWrite: false }), chim + puffs);
  mesh.frustumCulled = false;
  const live = Array.from({ length: puffs }, () => ({ x: 0, y: -50, z: 0, age: 9 })), r = rng(8), off = sources.map(() => r()), o = {};
  let next = 0, clock = 0;
  return { mesh, update(t, dt, now) {
    sources.forEach(([x, y, z, from = 0], i) => { for (let j = 0; j < per; j++) { const a = (t * 0.13 + j / per + off[i]) % 1; o.x = x + a * a * 2.4 + 0.2 * Math.sin(a * 9 + i); o.y = y + a * 4.2; o.z = z - a * 0.8; o.s = 0.95 * Math.sin(Math.min(1, a * 1.12) * Math.PI) ** 0.7 * (0.22 + a * 0.62); o.s = now - a / 0.13 < from + 0.5 ? 0.001 : o.s || 0.001; // no puff is older than its chimney
      mesh.setMatrixAt(i * per + j, mtx(o)); } });
    clock += dt;
    if (clock > 0.17 && now > WHEN.train + 3) { clock = 0; const p = live[next++ % puffs]; p.x = train.x; p.y = train.y; p.z = train.z; p.age = 0; }
    live.forEach((p, i) => { p.age += dt; const a = Math.min(1, p.age / 3.7); mesh.setMatrixAt(chim + i, mtx({ x: p.x + a * 1.6, y: p.y + a * 5, z: p.z, s: Math.max(0.001, (0.35 + a * 1.5) * (1 - a ** 3)) })); });
    mesh.instanceMatrix.needsUpdate = true;
  } };
}
