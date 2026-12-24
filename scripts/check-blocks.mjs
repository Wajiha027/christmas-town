// Checks the opening's rules on the real models, independently of the builder:
//  1. no block passes through one that landed before it   2. no two flat faces share a plane, at rest or on the way down.
// Run: node scripts/check-blocks.mjs [name]   (exit code 1 if anything fails)
import { lod } from '../src/kit.js';
import { HOUSE_TYPES } from '../src/houses.js';
import { SHOPS, buildShop } from '../src/shops.js';
import { LANDMARKS, christmasTree, carousel } from '../src/landmarks.js';

import { CABLE_PARTS } from '../src/cable.js';
const only = process.argv[2], CELL = 0.055, SINK = 0.13;
const models = [
  ...HOUSE_TYPES.map((f, i) => ['house ' + 'ABECDF'[i], () => f([])]),
  ...SHOPS.map((s, i) => ['shop ' + s.name, () => buildShop(i, [])]),
  ...['chapel', 'inn', 'workshop', 'station', 'rink', 'stall'].map((n, i) => [n, () => LANDMARKS[i].make([])]),
  ['tree', () => christmasTree()],
  ...CABLE_PARTS.slice(0, 4).map(([n, , make]) => [n, () => make(0)]),
];
let bad = 0;
const f3 = (v) => v.map((x) => x.toFixed(2)).join(',');

function collisions(P, I, B, H, top) {
  const N = I.length / 3, cells = new Map(), times = [...new Set(Array.from({ length: P.length / 3 }, (_, i) => B[i * 4]))].sort((a, b) => a - b), rank = new Map(times.map((t, i) => [t, i]));
  for (let t = 0; t < N; t++) {
    const [a, b, c] = [I[t * 3] * 3, I[t * 3 + 1] * 3, I[t * 3 + 2] * 3], r = rank.get(B[(a / 3) * 4]);
    const l = Math.max(Math.hypot(P[b] - P[a], P[b + 1] - P[a + 1], P[b + 2] - P[a + 2]), Math.hypot(P[c] - P[a], P[c + 1] - P[a + 1], P[c + 2] - P[a + 2]), Math.hypot(P[c] - P[b], P[c + 1] - P[b + 1], P[c + 2] - P[b + 2]));
    const n = Math.max(1, Math.ceil(l / (CELL * 0.8)));
    for (let i = 0; i <= n; i++) for (let j = 0; j <= n - i; j++) {
      const u = i / n, v = j / n, w = 1 - u - v, x = P[a] * w + P[b] * u + P[c] * v, y = P[a + 1] * w + P[b + 1] * u + P[c + 1] * v, z = P[a + 2] * w + P[b + 2] * u + P[c + 2] * v;
      const key = Math.round(x / CELL) * 100003 + Math.round(z / CELL); let m = cells.get(key); if (!m) cells.set(key, (m = new Map()));
      const e = m.get(r); if (!e) m.set(r, [y, y, x, z]); else { if (y < e[0]) e[0] = y; if (y > e[1]) e[1] = y; }
    }
  }
  // neighbouring panels stand 1 cm apart and share a column, so a hit only counts where it is at least two columns wide each way
  const raw = new Map(), hits = new Map();
  for (const [cell, m] of cells) { const s = [...m].sort((a, b) => a[0] - b[0]); for (let i = 1; i < s.length; i++) for (let j = 0; j < i; j++) { const d = s[j][1][1] - s[i][1][0]; if (d > SINK) { const k = s[j][0] + '>' + s[i][0]; if (!raw.has(k)) raw.set(k, new Map()); raw.get(k).set(cell, { d, at: [s[i][1][2], s[i][1][0], s[i][1][3]] }); } } }
  for (const [k, m] of raw) for (const [c, e] of m) { if (!m.has(c + 1) || !m.has(c + 100003) || !m.has(c + 100004)) continue; const h = hits.get(k) || { d: 0, n: 0 }; h.n++; if (e.d > h.d) { h.d = e.d; h.at = e.at; } hits.set(k, h); }
  return [...hits].filter(([, h]) => h.n >= 3).sort((a, b) => b[1].n * b[1].d - a[1].n * a[1].d).map(([k, h]) => { const [e, l] = k.split('>').map((q) => times[q].toFixed(2)); return `block ${l}s passes ${h.d.toFixed(2)}m into block ${e}s at ${f3(h.at)} (${h.n} columns)`; });
}

const area = (p) => { let s = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; };
function clip(s, c) { if (area(c) < 0) c = [...c].reverse(); let out = s; for (let i = 0; i < c.length && out.length; i++) { const a = c[i], b = c[(i + 1) % c.length], side = (p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]), inp = out; out = []; for (let j = 0; j < inp.length; j++) { const p = inp[j], q = inp[(j + 1) % inp.length], dp = side(p), dq = side(q); if (dp >= 0) out.push(p); if (dp >= 0 !== dq >= 0) { const t = dp / (dp - dq); out.push([p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])]); } } } return out; }
function coplanar(P, I, B, parts) {
  const tris = [], buckets = new Map(), EPS = 0.0009;
  for (let t = 0; t < I.length / 3; t++) {
    const v = [0, 1, 2].map((q) => [P[I[t * 3 + q] * 3], P[I[t * 3 + q] * 3 + 1], P[I[t * 3 + q] * 3 + 2]]), [a, b, c] = v;
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]; let n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; const l = Math.hypot(...n); if (l < 0.003) continue;
    n = n.map((x) => x / l); const k = n.findIndex((x) => Math.abs(x) > 1e-3); if (n[k] < 0) n = n.map((x) => -x);
    const d = n[0] * a[0] + n[1] * a[1] + n[2] * a[2], T = { v, n, d, t: B[I[t * 3] * 4], part: parts[I[t * 3]] }; tris.push(T);
    const nk = n.map((x) => Math.round(x * 200)).join(), bk = Math.floor(d / 0.002); for (const q of [bk, bk + 1]) { const key = nk + '|' + q; if (!buckets.has(key)) buckets.set(key, []); buckets.get(key).push(T); }
  }
  const seen = new Map();
  for (const list of buckets.values()) for (let i = 0; i < list.length; i++) for (let j = 0; j < i; j++) {
    const A = list[i], C = list[j]; if (A.part === C.part || Math.abs(A.d - C.d) > EPS || A.n[0] * C.n[0] + A.n[1] * C.n[1] + A.n[2] * C.n[2] < 0.99999) continue;
    const m = A.n.map(Math.abs), ax = m.indexOf(Math.max(...m)), pr = (p) => p.filter((_, q) => q !== ax), upright = m[1] < 0.01 && A.t !== C.t;
    let pa = A.v.map(pr), pc = C.v.map(pr), o;
    if (upright) { const [late, early] = A.t > C.t ? [pa, pc] : [pc, pa], h = ax === 0 ? 1 : 0, y = 1 - h, r = (p) => [Math.min(...p.map((q) => q[h])), Math.max(...p.map((q) => q[h])), Math.min(...p.map((q) => q[y])), Math.max(...p.map((q) => q[y]))], L = r(late), E = r(early), wx = Math.min(L[1], E[1]) - Math.max(L[0], E[0]), wy = E[3] - L[2]; o = wx > 0.01 && wy > 0.02 ? wx * wy : 0; }
    else { const q = clip(pa, pc); o = q.length > 2 ? Math.abs(area(q)) : 0; }
    if (o > 0.004) { const k = Math.min(A.part, C.part) + '&' + Math.max(A.part, C.part), s = seen.get(k); if (!s || s.o < o) seen.set(k, { o, at: A.v[0], n: A.n, ts: [A.t, C.t] }); }
  }
  return [...seen.values()].sort((a, b) => b.o - a.o).map((s) => `shared plane ${s.o.toFixed(3)}m² at ${f3(s.at)} facing ${f3(s.n)} blocks ${s.ts.map((t) => t.toFixed(2))}`);
}

for (const [name, make] of models) {
  if (only && !name.includes(only)) continue;
  for (const low of [false, true]) {
    lod.low = low; const k = make(), g = k.geo(), P = g.attributes.position.array, I = g.index.array, B = g.attributes.aBuild.array;
    let top = 0; for (let i = 1; i < P.length; i += 3) top = Math.max(top, P[i]);
    const out = [...collisions(P, I, B), ...coplanar(P, I, B, k.q)];
    if (top > k.H) out.unshift(`top ${top.toFixed(1)} is above the drop ceiling ${k.H}`);
    bad += out.length;
    console.log(`${out.length ? 'FAIL' : 'ok  '} ${name}${low ? ' (light)' : ''}  ${new Set(k.b.filter((_, i) => i % 2 === 0)).size} blocks, done at ${(k.done).toFixed(1)}s, ${I.length / 3 | 0} tris`);
    out.slice(0, only ? 40 : 6).forEach((l) => console.log('     ' + l)); if (out.length > 6 && !only) console.log(`     …and ${out.length - 6} more`);
  }
}
console.log(bad ? `${bad} problems` : 'All clear'); process.exit(bad ? 1 : 0);
