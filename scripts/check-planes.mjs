// Finds every pair of flat faces that lie in the same plane and overlap: the cause of flicker.
// It checks the very objects the page draws (src/town.js): each model in its full and light version, then every object against
// its neighbours, then the same again while the blocks are falling and while cars, train, skaters, people and carousel move.
//
//   node scripts/check-planes.mjs            everything (runs its parts side by side)
//   node scripts/check-planes.mjs models     only faces inside one model     (add a name to narrow it down)
//   node scripts/check-planes.mjs town       only faces of different objects
//   node scripts/check-planes.mjs moving     only things that keep moving, sampled along their way
//
// GAP: measured on an Intel UHD chip with this camera, two faces need up to 4 mm between them to be told apart from 440 m.
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';

const GAP = 0.005, AREA = 4e-4, DOTMIN = Math.cos((2.5 * Math.PI) / 180), CELL = 0.3, [, , part0, only] = process.argv, [mode, half] = (part0 || '').split('-');
if (!mode) {
  const me = fileURLToPath(import.meta.url), run = (m) => new Promise((ok) => { const p = spawn(process.execPath, [me, m]); let s = ''; p.stdout.on('data', (d) => (s += d)); p.stderr.on('data', (d) => (s += d)); p.on('close', (c) => ok([m, c, s])); });
  const all = await Promise.all(['models', 'town', 'moving-1', 'moving-2'].map(run));
  all.forEach(([m, , s]) => console.log(`== ${m} ==\n${s}`));
  const bad = all.some(([, c]) => c); console.log(bad ? 'FLAT FACES STILL SHARE A PLANE' : 'ALL CLEAR'); process.exit(bad ? 1 : 0);
}
// just enough of a browser for the painted textures
const pen = () => new Proxy({}, { get: (o, k) => (k in o ? o[k] : k === 'measureText' ? () => ({ width: 40 }) : () => ({ addColorStop() {} })), set: (o, k, v) => ((o[k] = v), true) });
globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: pen }) };
const { buildTown } = await import('../src/town.js'), { crowds, models } = await import('../src/detail.js'), { WHEN } = await import('../src/opening.js'), { DROP, lod } = await import('../src/kit.js'), { figureGeo, piecesOf } = await import('../src/figure.js');
const scene = new THREE.Scene(), T = buildTown(scene);

// ---- triangles ------------------------------------------------------------------
// One record per triangle: corners, unit normal, plane offset, part, landing time (null = never falls), drop height.
function triangles(geo, M, start = 0) {
  const P = geo.attributes.position, B = geo.attributes.aBuild, I = geo.index, part = geo.userData.part, n = I ? I.count : P.count, out = [], w = new Float64Array(P.count * 3), v = new THREE.Vector3();
  for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); if (M) v.applyMatrix4(M); w[i * 3] = v.x; w[i * 3 + 1] = v.y; w[i * 3 + 2] = v.z; }
  for (let i = 0; i < n; i += 3) {
    const ia = I ? I.getX(i) : i, a = ia * 3, b = (I ? I.getX(i + 1) : i + 1) * 3, c = (I ? I.getX(i + 2) : i + 2) * 3;
    const ux = w[b] - w[a], uy = w[b + 1] - w[a + 1], uz = w[b + 2] - w[a + 2], x2 = w[c] - w[a], y2 = w[c + 1] - w[a + 1], z2 = w[c + 2] - w[a + 2];
    const nx = uy * z2 - uz * y2, ny = uz * x2 - ux * z2, nz = ux * y2 - uy * x2, l = Math.hypot(nx, ny, nz); if (l / 2 < AREA) continue;
    if (Math.max(w[a + 1], w[b + 1], w[c + 1]) < -0.02 && Math.hypot(w[a], w[a + 2]) < 111) continue; // buried under the snowfield
    const p = [w[a], w[a + 1], w[a + 2], w[b], w[b + 1], w[b + 2], w[c], w[c + 1], w[c + 2]], lo = [0, 1, 2].map((e) => Math.min(p[e], p[e + 3], p[e + 6])), hi = [0, 1, 2].map((e) => Math.max(p[e], p[e + 3], p[e + 6]));
    out.push({ p, n: [nx / l, ny / l, nz / l], d: (nx * w[a] + ny * w[a + 1] + nz * w[a + 2]) / l, lo, hi, part: part ? part[ia] : 0, t: B && B.getZ(ia) > 0 ? B.getX(ia) + start : null, H: B ? B.getZ(ia) : 0 });
  }
  return out;
}
// ---- one pair ---------------------------------------------------------------------
const cut = (poly, f) => { const out = []; for (let i = 0; i < poly.length; i++) { const p = poly[i], q = poly[(i + 1) % poly.length], a = f(p), b = f(q); if (a >= 0) out.push(p); if (a >= 0 !== b >= 0) { const s = a / (a - b); out.push([p[0] + s * (q[0] - p[0]), p[1] + s * (q[1] - p[1])]); } } return out; };
const size = (p) => { let s = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } return Math.abs(s) / 2; };
const flat = (T3, u, v) => [[T3.p[u], T3.p[v]], [T3.p[u + 3], T3.p[v + 3]], [T3.p[u + 6], T3.p[v + 6]]];
function overlap(A, B, u, v) {
  let q = flat(A, u, v); const c = flat(B, u, v), turn = (c[1][0] - c[0][0]) * (c[2][1] - c[0][1]) - (c[1][1] - c[0][1]) * (c[2][0] - c[0][0]) < 0 ? -1 : 1;
  for (let i = 0; i < 3 && q.length > 2; i++) { const a = c[i], b = c[(i + 1) % 3]; q = cut(q, (p) => turn * ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]))); }
  return q;
}
const across = (A) => { const m = A.n.map(Math.abs), k = m[0] > m[1] ? (m[0] > m[2] ? 0 : 2) : m[1] > m[2] ? 1 : 2; return [(k + 1) % 3, (k + 2) % 3, k]; };
const depth = (A, u, v, k, p) => (A.d - A.n[u] * p[0] - A.n[v] * p[1]) / A.n[k];
const parallel = (A, B) => Math.abs(A.n[0] * B.n[0] + A.n[1] * B.n[1] + A.n[2] * B.n[2]) > DOTMIN;
// Area where both faces lie within GAP of each other, standing still.
function resting(A, B) {
  for (let e = 0; e < 3; e++) if (A.lo[e] > B.hi[e] + GAP || B.lo[e] > A.hi[e] + GAP) return 0;
  const [u, v, k] = across(A), G = GAP / Math.abs(A.n[k]); let q = overlap(A, B, u, v); if (q.length < 3 || size(q) * 1 < AREA * 0.5) return 0;
  const g = (p) => depth(A, u, v, k, p) - depth(B, u, v, k, p);
  q = cut(q, (p) => G - g(p)); if (q.length > 2) q = cut(q, (p) => G + g(p));
  const s = q.length > 2 ? size(q) / Math.abs(A.n[k]) : 0; return s >= AREA ? s : 0;
}
// Upright faces: a block sliding down past another keeps the same distance all the way, so a shared plane would flicker for the whole slide.
function sliding(A, B) {
  if (Math.abs(A.n[1]) > 0.02 || Math.abs(B.n[1]) > 0.02 || A.t === B.t) return 0;
  const [L, E] = (A.t ?? -1e9) > (B.t ?? -1e9) ? [A, B] : [B, A]; if (L.t === null) return 0;
  const h = Math.abs(A.n[0]) > Math.abs(A.n[2]) ? 2 : 0, k = 2 - h, a = Math.max(L.lo[h], E.lo[h]), b = Math.min(L.hi[h], E.hi[h]); if (b - a < 0.02 || E.hi[1] < L.lo[1] || E.lo[1] > L.hi[1] + L.H) return 0;
  const span = (Q, u) => { let lo = 1e9, hi = -1e9; for (let i = 0; i < 3; i++) { const j = ((i + 1) % 3) * 3, m = i * 3, s = (u - Q.p[m + h]) / (Q.p[j + h] - Q.p[m + h]); if (s >= 0 && s <= 1) { const y = Q.p[m + 1] + s * (Q.p[j + 1] - Q.p[m + 1]); lo = Math.min(lo, y); hi = Math.max(hi, y); } } return [lo, hi]; };
  const at = (Q, u) => (Q.d - Q.n[h] * u) / Q.n[k]; let area = 0;
  for (let i = 0; i < 6; i++) { const u = a + ((i + 0.5) / 6) * (b - a), l = span(L, u), e = span(E, u), y = Math.min(e[1] - l[0], l[1] - l[0], e[1] - e[0]); if (y > 0.01 && Math.abs(at(L, u) - at(E, u)) * Math.abs(A.n[k]) < GAP) area += y * ((b - a) / 6); }
  return area >= AREA ? area : 0;
}
// Every other slope: planes can only meet on the way if the later block ends up below the earlier one, having dropped through its level.
function passing(A, B) {
  if (A.t === B.t || Math.abs(A.n[1]) < 0.02) return 0;
  const [L, E] = (A.t ?? -1e9) > (B.t ?? -1e9) ? [A, B] : [B, A]; if (L.t === null || L.lo[1] > E.hi[1]) return 0;
  if (L.n[1] * E.n[1] < 0) return 0; // back to back: neither side can be seen where they meet
  const q = overlap(L, E, 0, 2); if (q.length < 3 || size(q) < AREA) return 0;
  const y = (Q, p) => (Q.d - Q.n[0] * p[0] - Q.n[2] * p[1]) / Q.n[1]; let c = 0; for (const p of q) c += (y(E, p) - y(L, p)) / q.length;
  return c > GAP && c < L.H ? size(q) : 0;
}
// ---- searching ---------------------------------------------------------------------
// Buckets by position (upright faces that fall: by column), only compares nearly parallel faces. skip(A,B) drops pairs that never exist.
function search(list, others, test, columns, emit, only = null, CELL = 0.3) {
  const grid = new Map(), key = (x, y, z) => ((x + 4096) * 8192 + (z + 4096)) * 256 + y, R = (v) => Math.floor(v / CELL), same = !others, o0 = only ? [0, 1, 2].map((e) => R(only.lo[e] - GAP)) : [-1e9, -1e9, -1e9], o1 = only ? [0, 1, 2].map((e) => R(only.hi[e] + GAP)) : [1e9, 1e9, 1e9]; // only: the box both objects share
  const each = (t, f) => { const x1 = Math.min(o1[0], R(t.hi[0] + GAP)), y1 = Math.min(o1[1], R(t.hi[1] + GAP)), z1 = Math.min(o1[2], R(t.hi[2] + GAP)); for (let x = Math.max(o0[0], R(t.lo[0] - GAP)); x <= x1; x++) for (let z = Math.max(o0[2], R(t.lo[2] - GAP)); z <= z1; z++) if (columns) f(key(x, 0, z), x, 0, z); else for (let y = Math.max(o0[1], R(t.lo[1] - GAP)); y <= y1; y++) f(key(x, y + 64, z), x, y, z); };
  const first = (A, B, x, y, z) => x === Math.max(o0[0], R(A.lo[0] - GAP), R(B.lo[0] - GAP)) && z === Math.max(o0[2], R(A.lo[2] - GAP), R(B.lo[2] - GAP)) && (columns || y === Math.max(o0[1], R(A.lo[1] - GAP), R(B.lo[1] - GAP)));
  for (const t of list) each(t, (k) => { let c = grid.get(k); if (!c) grid.set(k, (c = [])); c.push(t); });
  if (same) list.forEach((t, i) => (t.i = i));
  for (const t of others || list) each(t, (k, x, y, z) => { const c = grid.get(k); if (c) for (const o of c) if ((!same || (o.i < t.i && o.part !== t.part)) && parallel(o, t) && first(o, t, x, y, z)) { const a = test(o, t); if (a) emit(o, t, a); } });
}
const report = new Map(); // one line per pair of parts
const colour = (g, part) => { const q = g.userData.part, i = q ? q.indexOf(part) : 0, c = g.attributes.color; return c ? '#' + new THREE.Color(c.getX(i), c.getY(i), c.getZ(i)).getHexString() : '(picture)'; };
const f2 = (v) => v.map((x) => x.toFixed(2)).join(' ');
function note(kind, a, b, A, B, area, times = 1) { const k = [kind, a, b].join(' | '), r = report.get(k) || { area: 0, n: 0, at: '' }; r.n += times; if (area > r.area) { r.area = area; r.at = `at ${f2(A.lo)} … ${f2(A.hi)}, facing ${f2(A.n)}, at an angle of ${((Math.acos(Math.min(1, Math.abs(A.n[0] * B.n[0] + A.n[1] * B.n[1] + A.n[2] * B.n[2]))) * 180) / Math.PI).toFixed(1)}°`; } report.set(k, r); }

// ---- what is drawn -------------------------------------------------------------------
const mesh = (name, m, o = {}) => ({ name, versions: [m.geometry], M: () => { m.updateWorldMatrix(true, false); return m.matrixWorld; }, start: 0, ...o });
const things = [], minScale = (c) => Math.min(...c.s.map((_, i) => new THREE.Vector3().setFromMatrixScale(new THREE.Matrix4().fromArray(c.m, i * 16)).toArray().reduce((a, b) => Math.min(a, b))));
for (const m of models) things.push({ name: m.name, versions: [m.hi.geometry, m.lo.geometry], M: () => { m.hi.updateWorldMatrix(true, false); return m.hi.matrixWorld; }, start: 0 });
for (const c of crowds) for (let i = 0; i < c.n; i++) things.push({ name: c.name, versions: [c.hi.geometry, c.lo.geometry], M: () => new THREE.Matrix4().fromArray(c.m, i * 16), start: c.g[i * 2], walk: c.g[i * 2 + 1], small: true });
things.push(mesh('ground', T.nature.userData.disc), mesh('hills', T.nature.children[1]), mesh('ice', T.ice), mesh('carousel base', T.ride.children[0]), mesh('carousel top', T.horses), mesh('tree lights', T.sparkle), mesh('light strings', T.props.wires), mesh('track', T.track.children[0]), mesh('signs', T.signs));
const each = (name, im, part) => Array.from({ length: im.count }, (_, i) => ({ name, versions: [im.geometry], start: im.geometry.attributes.iGo?.getX(i) ?? 0, M: () => { im.updateWorldMatrix(true, false); const m = new THREE.Matrix4(); im.getMatrixAt(i, m); return m.premultiply(im.matrixWorld); }, small: true, ...part }));
things.push(...each('sleeper', T.track.children[1]));
const [engine, tender, coaches] = T.train.group.children;
const movers = [mesh('engine', engine), mesh('tender', tender), ...each('coach', coaches), ...each('car', T.cars.kinds[0]), ...each('pick-up', T.cars.kinds[1]), ...T.cable.cars.map((m) => mesh('cable cabin', m))];
const never = (t) => ({ ...t, t: null }), box = (l) => { const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const t of l) for (let e = 0; e < 3; e++) { lo[e] = Math.min(lo[e], t.lo[e]); hi[e] = Math.max(hi[e], t.hi[e]); } return { lo, hi }; };
const near = (a, b, c) => { for (let e = 0; e < 3; e++) if (!(c && e === 1) && (a.lo[e] > b.hi[e] + GAP || b.lo[e] > a.hi[e] + GAP)) return false; return true; };
let faces = 0;

if (mode === 'models') {
  const santa = T.santa.sled, list = [];
  for (const m of models) list.push([m.name, m.hi.geometry, 1], [m.name + ' (light)', m.lo.geometry, 1]);
  for (const c of crowds) { const s = minScale(c); list.push([c.name, c.hi.geometry, s], [c.name + ' (light)', c.lo.geometry, s]); }
  list.push(['carousel base', T.ride.children[0].geometry, 1], ['carousel top', T.horses.geometry, 1], ['tree lights', T.sparkle.geometry, 1], ['light strings', T.props.wires.geometry, 1], ['track', T.track.children[0].geometry, 1], ['sleeper', T.track.children[1].geometry, 1], ['engine', engine.geometry, 1], ['tender', tender.geometry, 1], ['coach', coaches.geometry, 1], ['car', T.cars.kinds[0].geometry, 1], ['pick-up', T.cars.kinds[1].geometry, 1], ['cable cabin', T.cable.cars[0].geometry, 1], ['present', T.santa.gift.geometry, 0.55], ['Santa', santa.geometry, 1.25]);
  // people: every hat, hair and coat, in combinations that really occur
  for (const o of T.people.all) for (const low of [false, true]) { lod.low = low; const g = figureGeo(piecesOf(o.look.b[3])); lod.low = false; list.push(['person' + (low ? ' (light)' : ''), g, Math.min(o.sx, o.sy)]); }
  const seen = new Set();
  for (const [name, geo, s] of list) {
    if (only && !name.includes(only)) continue;
    const tris = triangles(geo, new THREE.Matrix4().makeScale(s, s, s)), had = report.size; faces += tris.length; seen.add(name);
    const say = (kind) => (A, B, a) => note(kind, name, `part ${Math.min(A.part, B.part)} ${colour(geo, Math.min(A.part, B.part))} & part ${Math.max(A.part, B.part)} ${colour(geo, Math.max(A.part, B.part))}`, A, B, a);
    search(tris, null, resting, false, say('AT REST'));
    const up = tris.filter((t) => Math.abs(t.n[1]) <= 0.02), slope = tris.filter((t) => Math.abs(t.n[1]) > 0.02);
    if (new Set(tris.map((t) => t.t)).size > 1) { search(up, null, sliding, true, say('FALLING')); search(slope, null, passing, true, say('PASSING')); }
    for (const q of geo.userData.stuck || []) if (process.env.STUCK) console.log('stuck', name, q.join(' '), colour(geo, q[0]));
    if (only || report.size > had) console.log(`${report.size > had ? 'FAIL' : 'ok  '} ${name}: ${report.size - had} pairs`);
  }
  console.log(`${seen.size} model versions, ${faces} flat faces`);
} else if (mode === 'town') {
  // Triangles are only made for objects whose boxes meet; falling objects are compared by column.
  const cache = new Map(), tri = (o, v) => { const k = o.id * 2 + v; if (!cache.has(k)) cache.set(k, triangles(o.versions[v], o.M(), o.start)); return cache.get(k); };
  things.forEach((o, i) => { o.id = i; const b = new THREE.Box3().makeEmpty(); for (const g of o.versions) { g.computeBoundingBox(); b.union(g.boundingBox.clone().applyMatrix4(o.M())); } o.box = { lo: b.min.toArray(), hi: b.max.toArray() }; });
  const spent = {}; // big things are looked up by 8 m tiles
  const tiles = new Map(), T8 = (v) => Math.floor(v / 8), around = (o, v, bx) => { const l = tri(o, v); if (o.box.hi[0] - o.box.lo[0] < 30) return l; const k = o.id * 2 + v; let m = tiles.get(k); if (!m) { tiles.set(k, (m = new Map())); for (const t of l) for (let x = T8(t.lo[0]); x <= T8(t.hi[0]); x++) for (let z = T8(t.lo[2]); z <= T8(t.hi[2]); z++) { const q = x * 1000 + z; if (!m.has(q)) m.set(q, []); m.get(q).push(t); } } const s = new Set(); for (let x = T8(bx.lo[0] - GAP); x <= T8(bx.hi[0] + GAP); x++) for (let z = T8(bx.lo[2] - GAP); z <= T8(bx.hi[2] + GAP); z++) for (const t of m.get(x * 1000 + z) || []) s.add(t); return [...s]; };
  const share = (a, b) => ({ lo: a.box.lo.map((v, e) => Math.max(v, b.box.lo[e])), hi: a.box.hi.map((v, e) => Math.min(v, b.box.hi[e])) });
  things.find((o) => o.name === 'ground').flat = true;
  const order = [...things].sort((a, b) => a.box.lo[0] - b.box.lo[0]); let pairs = 0;
  for (let i = 0; i < order.length; i++) for (let j = i + 1; j < order.length && order[j].box.lo[0] <= order[i].box.hi[0] + GAP; j++) {
    const a = order[i], b = order[j], falls = !/^(hills|ground|ice)$/.test(a.name) && !/^(hills|ground|ice)$/.test(b.name) && !/^forest/.test(a.name + b.name);
    if (only && !(a.name + ' ' + b.name).includes(only)) continue;
    if (!near(a.box, b.box, falls)) continue; const still = near(a.box, b.box), clock = performance.now(); pairs++;
    for (let va = 0; va < a.versions.length; va++) for (let vb = 0; vb < b.versions.length; vb++) {
      const pick = (l, o, c) => l.filter((t) => near(t, o.box, c)), say = (kind) => (A, B, s) => note(kind, a.name < b.name ? a.name : b.name, a.name < b.name ? b.name : a.name, A, B, s);
      if (still) { const A = pick(around(a, va, b.box), b), B = pick(around(b, vb, a.box), a); faces += A.length + B.length; if (A.length && B.length) search(A, B, resting, false, say('AT REST'), share(a, b), /hills|ground/.test(a.name + b.name) ? 2 : /pine/.test(a.name) && /pine/.test(b.name) ? 0.6 : 0.3); }
      if (falls && !a.walk && !b.walk) { const A = pick(around(a, va, b.box), b, true), B = pick(around(b, vb, a.box), a, true); if (!A.length || !B.length) continue; const up = (t) => Math.abs(t.n[1]) <= 0.02, no = (t) => !up(t); search(A.filter(up), B.filter(up), sliding, true, say('FALLING'), share(a, b)); search(A.filter(no), B.filter(no), passing, true, say('PASSING'), share(a, b)); }
    }
    if (cache.size > 6000) cache.clear();
    if (process.env.TIME) { const k = a.name + ' + ' + b.name; (spent[k] ??= [0, 0])[0] += performance.now() - clock; spent[k][1]++; if (performance.now() > +process.env.TIME) { console.log(i, order.length, Object.entries(spent).sort((x, y) => y[1][0] - x[1][0]).slice(0, 14).map(([k, v]) => k + ' ' + v.map(Math.round))); process.exit(); } }
  }
  console.log(`${things.length} objects, ${pairs} neighbouring pairs, ${faces} faces compared`);
} else { // moving: put everything where it is at each moment, then compare
  const cache = new Map(), rest = (o, v) => { const k = o.id * 2 + v; if (!cache.has(k)) cache.set(k, triangles(o.versions[v], o.M(), 0).map(never)); return cache.get(k); }, bounds = (o) => { const b = new THREE.Box3().makeEmpty(); for (const g of o.versions) { g.computeBoundingBox(); b.union(g.boundingBox.clone().applyMatrix4(o.M())); } return { lo: b.min.toArray(), hi: b.max.toArray() }; };
  const still = things.filter((o) => !o.walk && o.name !== 'carousel top' && !/^forest|hills/.test(o.name)); still.forEach((o, i) => { o.id = i; o.box = bounds(o); });
  const walkers = things.filter((o) => o.walk).map((o) => { const home = o.M(), s = home.getMaxScaleOnAxis(); let now = 0; return { ...o, home, set(t) { now = t; }, M() { const D = Math.min(7, Math.max(1.5, o.walk / 3.6)), w = Math.min(1, Math.max(0, (now - o.start) / D)), e = w * w * (3 - 2 * w), y = Math.abs(Math.sin((now - o.start) * 8)) * 0.07 * Math.min(1, (1 - w) * 8) * (w < 0.999 ? 1 : 0); return home.clone().multiply(new THREE.Matrix4().makeTranslation(0, y, (-o.walk * (1 - e)) / s)); } }; });
  const top = things.find((o) => o.name === 'carousel top'); let looks = 0, before = 0;
  const from = WHEN.cars + 1, to = WHEN.end + 6, mid = 26; // moving-1 and moving-2 share the work
  // Passing through a surface takes less than a frame. What flickers is two faces that are still together a frame (1/60 s) later.
  const last = new Map(), met = new Map();
  for (let t = from; t < to; t += 0.35) {
    for (let i = 0; i < 7; i++) T.cars.update(0.05, t - 0.35 + (i + 1) * 0.05, []); T.cable.update(0.35, t); T.train.update(t - before > 1 ? 0 : 0.35, t); before = t; T.horses.rotation.y += 0.098; walkers.forEach((w) => w.set(t)); if ((half === '1' && t > mid) || (half === '2' && t <= mid)) continue; if (process.env.TIME && performance.now() > +process.env.TIME) { console.log('stopped at', t); break; }
    const now = [...movers, top, ...walkers.filter((w) => t > w.start && t < w.start + 7.5)].filter((o) => { if (t < o.start + (o.walk ? 0 : DROP)) return false; const k = o.M().elements.join(), same = last.get(o) === k; last.set(o, k); return !same; }).map((o) => ({ o, box: bounds(o), tris: o.versions.map((g) => triangles(g, o.M()).map(never)) }));
    const later = new Map(); let hits = [];
    const say = (a, b, oa, ob, tb) => (A, B, s) => hits.push([a, b, A, B, s, oa, ob]);
    now.forEach((m, i) => {
      const go = (o, bx, tr) => { if (!near(m.box, bx)) return; looks++; m.tris.forEach((l, v) => { const A = l.filter((q) => near(q, bx)); tr().forEach((l2) => { const B = l2.filter((q) => near(q, m.box)); if (A.length && B.length) search(A, B, resting, false, say(m.o.name, o.name, m.o, o), { lo: m.box.lo.map((v, e) => Math.max(v, bx.lo[e])), hi: m.box.hi.map((v, e) => Math.min(v, bx.hi[e])) }); }); }); };
      still.forEach((o) => go(o, o.box, () => o.versions.map((_, v) => rest(o, v)))); now.slice(0, i).forEach((q) => go(q.o, q.box, () => q.tris));
    });
    if (hits.length) {
      walkers.forEach((w) => w.set(t + 1 / 60));
      const next = (o, T0) => { if (!o.walk) return [T0]; let l = later.get(o); if (!l) later.set(o, (l = o.versions.map((g) => triangles(g, o.M()).map(never)).flat())); return l.filter((q) => q.part === T0.part && q.n[0] * T0.n[0] + q.n[1] * T0.n[1] + q.n[2] * T0.n[2] > 0.995); };
      for (const [a, b, A, B, s, oa, ob] of hits) if (next(oa, A).some((p) => next(ob, B).some((q) => parallel(p, q) && near(p, q) && resting(p, q)))) note('MOVING', a < b ? a : b, a < b ? b : a, A, B, s);
      walkers.forEach((w) => w.set(t)); hits = [];
    }
  }
  if (process.env.TIME) console.log('took', Math.round(performance.now()));
  console.log(`${looks} meetings of moving things looked at`);
}
const rows = [...report].sort((a, b) => a[0].localeCompare(b[0]) || b[1].area - a[1].area), by = {}; for (const [k] of rows) { const q = k.split(' | ')[0]; by[q] = (by[q] || 0) + 1; }
rows.forEach(([k, r]) => console.log(`${k}: ${(r.area * 1e4).toFixed(0)} cm² (${r.n} triangle pairs) ${r.at}`));
console.log(rows.length ? `${rows.length} pairs share a plane: ${JSON.stringify(by)}` : 'No two faces share a plane'); process.exit(rows.length ? 1 : 0);
