// Checks how whole things meet in the town: nothing may drop through (or stand inside) something else, and cars must not touch anyone.
// Run: node scripts/check-town.mjs
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { lod, mtx, rng } from '../src/kit.js';
import { housePlots, PLAZA, streetDistance } from '../src/layout.js';
import { HOUSE_TYPES } from '../src/houses.js';
import { SHOPS, buildShop } from '../src/shops.js';
import { LANDMARKS, christmasTree } from '../src/landmarks.js';
import { buildNature } from '../src/nature.js';
import { buildProps } from '../src/props.js';
import { CABLE_PARTS } from '../src/cable.js';
import { WHEN, beginsAt } from '../src/opening.js';

const [, , part] = process.argv;
if (!part) { // the four parts run side by side
  const me = fileURLToPath(import.meta.url), all = await Promise.all(['standing', 'life', 'opening', 'throwing'].map((m) => new Promise((ok) => { const p = spawn(process.execPath, [me, m]); let s = ''; p.stdout.on('data', (d) => (s += d)); p.stderr.on('data', (d) => (s += d)); p.on('close', (c) => ok([c, s])); })));
  all.forEach(([, s]) => process.stdout.write(s)); process.exit(all.some(([c]) => c) ? 1 : 0);
}
lod.low = true;
const CELL = 0.16, cells = new Map(), names = []; let id = 0;
const v = new THREE.Vector3();
function stamp(name, geo, at, start, H) {
  const me = id++; names[me] = name; const M = mtx(at), P = geo.attributes.position, B = geo.attributes.aBuild, I = geo.index, q = [];
  for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(M); q.push([v.x, v.y, v.z]); }
  for (let t = 0; t < I.count; t += 3) {
    const [a, b, c] = [q[I.getX(t)], q[I.getX(t + 1)], q[I.getX(t + 2)]], when = start + Math.max(0, B.getX(I.getX(t))), n = Math.max(1, Math.ceil(Math.max(...[[a, b], [b, c], [a, c]].map(([m, o]) => Math.hypot(m[0] - o[0], m[2] - o[2]))) / (CELL * 0.8)));
    for (let i = 0; i <= n; i++) for (let j = 0; j <= n - i; j++) {
      const u = i / n, w = j / n, s = 1 - u - w, x = a[0] * s + b[0] * u + c[0] * w, y = a[1] * s + b[1] * u + c[1] * w, z = a[2] * s + b[2] * u + c[2] * w, key = Math.round(x / CELL) * 100003 + Math.round(z / CELL);
      let m = cells.get(key); if (!m) cells.set(key, (m = new Map())); const e = m.get(me); if (!e) m.set(me, { lo: y, hi: y, t0: when, t1: when, x, z }); else { e.lo = Math.min(e.lo, y); e.hi = Math.max(e.hi, y); e.t0 = Math.min(e.t0, when); e.t1 = Math.max(e.t1, when); }
    }
  }
}
if (part === 'standing') {
const plots = housePlots(65); plots.forEach((p) => { p.start = beginsAt(p); });
HOUSE_TYPES.forEach((f, i) => { const g = f([]).geo(); plots.filter((p) => p.type === i).forEach((p) => stamp('house ' + 'ABECDF'[i], g, p, p.start)); });
SHOPS.forEach((_, i) => stamp('shop ' + i, buildShop(i, []).geo(), {}, WHEN.shops + Math.abs(i - 3.5) * 0.68));
LANDMARKS.forEach(({ at, make }, i) => stamp(['chapel', 'inn', 'workshop', 'station', 'rink'][i] || 'stall', make([]).geo(), {}, beginsAt(at)));
stamp('tree', christmasTree().geo(), PLAZA, WHEN.tree);
const groups = { n: 0 };
const crowd = (g, list, dist, o) => { const geo = g(), k = groups.n++; if (dist === 70 || o?.cast === false) return; list.forEach((p) => stamp((dist === 80 ? 'pine' : o?.name || 'prop' + k) + ` @${p.x.toFixed(1)},${p.z.toFixed(1)}`, geo, p, p.start)); };
buildNature(plots, null, crowd); buildProps(plots, crowd);
CABLE_PARTS.forEach(([name, at, make]) => { if (name !== 'cables') stamp(name, make(beginsAt(at)).geo(), {}, 0); });
const hits = new Map(), base = (n) => n.split(' @')[0];
for (const m of cells.values()) { const e = [...m]; for (let i = 0; i < e.length; i++) for (let j = 0; j < i; j++) { const [a, A] = e[i], [b, B] = e[j]; const [L, E, l, k] = A.t0 >= B.t0 ? [A, B, a, b] : [B, A, b, a]; const d = E.hi - L.lo; if (d > 0.15 && E.hi > 0.45) { const key = names[k] + '  <-  ' + names[l], h = hits.get(key) || { n: 0, d: 0 }; h.n++; if (d > h.d) { h.d = d; h.at = [L.x.toFixed(1), L.lo.toFixed(1), L.z.toFixed(1)]; } hits.set(key, h); } } }
const list = [...hits].filter(([, h]) => h.n >= 4).sort((a, b) => b[1].n - a[1].n);
list.slice(0, 40).forEach(([k, h]) => console.log(`HIT ${k}: ${h.n} columns, ${h.d.toFixed(2)}m at ${h.at}`));
console.log(`${list.length} overlaps between standing things`);
let bad = list.length; if (part === 'standing') process.exit(bad ? 1 : 0); }
let bad = 0;

// ---- Everyone and everything that moves, played for two minutes from the opening and for three minutes of ordinary life ----
const pen = () => new Proxy({}, { get: (o, k) => (k in o ? o[k] : k === 'measureText' ? () => ({ width: 40 }) : () => ({ addColorStop() {} })), set: (o, k, v) => ((o[k] = v), true) });
globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: pen }) }; lod.low = false;
const T = (await import('../src/town.js')).buildTown(new THREE.Scene()), { pose, TRACK_LEN } = await import('../src/railway.js'), { people: P, cars: C, solid, santa: S, cable } = T;
const inside = (c, x, z, m = 0) => { const dx = x - c.x, dz = z - c.z, f = dx * Math.sin(c.ry) + dz * Math.cos(c.ry), l = dx * Math.cos(c.ry) - dz * Math.sin(c.ry); return c.y < 0.2 && f < 2 + m && f > -2.3 - m && Math.abs(l) < 0.86 + m; };
const corners = (c) => [[0.86, 1.95], [-0.86, 1.95], [0.86, -2.2], [-0.86, -2.2], [0.86, 0], [-0.86, 0]].map(([a, b]) => [c.x + Math.sin(c.ry) * b + Math.cos(c.ry) * a, c.z + Math.cos(c.ry) * b - Math.sin(c.ry) * a]);
function live(name, late, from, to, throws) {
  P.reset(late); C.reset(); S.reset(); cable.reset(); const dt = 1 / 30, r = rng(3), n = { people: new Set(), 'people and cars': new Set(), 'cars and cars': new Set(), 'people in walls': new Set(), 'cars off the road': new Set(), 'turns on the spot': 0 }, was = new Map(), seen = new Map(), way = C.all.map(() => 0), at = C.all.map((c) => [c.x, c.z]), low = { sleigh: 99 }; let thrown = 0, k = 0;
  for (let t = from; t < to; t += dt) {
    P.update(dt, t, C.all); C.update(dt, t, P.shown.filter((o) => /route|wait|down/.test(o.state))); S.update(dt, t); if (k++ % 3) continue; const L = P.shown, walk = (o) => /lane|route|wait|stand/.test(o.state) && !(o.steps && o.state === 'route' && o.ps < 5);
    if (throws && t > from + 5 && t < to - 45 && k % 45 === 1) { const car = thrown % 3 === 2, set = car ? C : P, o = set.all[(r() * set.all.length) | 0]; if (/lane|stand|route|sleep/.test(o.state)) { const a = r() * 6.28, v = 4 + r() * 20; set.grab(o); set.hold(o, o.x, 6, o.z, t); set.toss(o, new THREE.Vector3(Math.cos(a) * v, 2 + r() * 9, Math.sin(a) * v)); thrown++; } }
    L.forEach((o, i) => {
      const w = was.get(o); if (w !== undefined && walk(o) && o.v < 0.1 && Math.abs(Math.atan2(Math.sin(o.ry - w), Math.cos(o.ry - w))) > 0.12) n['turns on the spot']++; was.set(o, o.ry); if (!walk(o)) return;
      if (!o.home.ice && solid.wallAt(o.x, o.z)) n['people in walls'].add(o.id + ' ' + solid.whoAt(o.x, o.z)?.name + ' ' + o.state + ' t' + t.toFixed(0));
      for (let j = 0; j < i; j++) if (walk(L[j]) && Math.hypot(o.x - L[j].x, o.z - L[j].z) < 0.38) n.people.add([o.id, L[j].id, o.state, L[j].state].join(' '));
      for (const c of C.all) if (t > c.start + 1 && /lane|turn/.test(c.state) && inside(c, o.x, o.z, 0.1)) n['people and cars'].add([o.id, c.id, o.state, c.state, t.toFixed(0)].join(' '));
    });
    C.all.forEach((c, i) => { way[i] += Math.hypot(c.x - at[i][0], c.z - at[i][1]); at[i] = [c.x, c.z]; if (!/lane|turn/.test(c.state)) return; const q = corners(c); if (q.some(([x, z]) => streetDistance(x, z) > -0.1)) n['cars off the road'].add(c.id); C.all.slice(0, i).forEach((o) => { if (/lane|turn/.test(o.state) && q.some(([x, z]) => inside(o, x, z))) n['cars and cars'].add([c.id, o.id, c.state, o.state, t.toFixed(0)].join(' ')); }); });
    if (S.group.visible && S.st.phase !== 'rest' && S.sled.position.y > 3) for (const u of [-5, -2, 1, 4]) { const y = S.sled.rotation.y, x = S.sled.position.x + Math.sin(y) * u * S.st.size, z = S.sled.position.z + Math.cos(y) * u * S.st.size, d = S.sled.position.y - Math.sin(S.sled.rotation.x) * u * S.st.size - solid.topAt(x, z); if (d < low.sleigh) Object.assign(low, { sleigh: d, x, z, who: solid.whoAt(x, z)?.name }); }
  }
  const lost = P.all.filter((o) => !/lane|stand|sleep|route|wait|sit/.test(o.state)).length + C.all.filter((c) => !/lane|turn/.test(c.state)).length;
  if (lost) console.log('   lost:', [...P.all, ...C.all].filter((o) => !/lane|stand|sleep|route|wait|sit|turn/.test(o.state)).map((o) => [o.state, o.x, o.y, o.z, o.vy].join(' ')));
  console.log(`${name}: ${Object.entries(n).map(([a, b]) => (b.size ?? b) + ' ' + a).join(', ')}${throws ? `, ${thrown} thrown, ${lost} not back on their feet` : ''}; least driven ${Math.min(...way) | 0} m; sleigh clears everything by ${low.sleigh.toFixed(1)} m at ${low.x?.toFixed(0)},${low.z?.toFixed(0)}; ${S.st.drops} presents, ${S.st.landings} landings`);
  for (const [a, b] of Object.entries(n)) if (b.size) console.log('   ' + a + ': ' + [...b].slice(0, 4).join(' | '));
  return n['people and cars'].size + n['cars and cars'].size + n['people in walls'].size + n['cars off the road'].size + n['turns on the spot'] + lost + (low.sleigh < 0.3) + (Math.min(...way) < 100) + (name === 'ordinary life' ? n.people.size : 0);
}
if (part === 'life') bad += live('ordinary life', true, 44, 224); if (part === 'opening') bad += live('opening', false, WHEN.people - 2, 130); if (part === 'throwing') bad += live('with throwing', true, 44, 164, true);
let rail = 1e9, at; for (let s = 0; s < TRACK_LEN; s += 0.5) { const q = pose(s); const d = streetDistance(q.x, q.z); if (d < rail) { rail = d; at = q; } } if (part === 'life') console.log(`the railway stays ${rail.toFixed(1)} m from every street (nearest at ${at.x.toFixed(0)},${at.z.toFixed(0)})`);
process.exit(bad || rail < 3 ? 1 : 0);
