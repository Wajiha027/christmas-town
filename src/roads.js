// The street network: lanes for cars, pavements for people, and a map of what is solid for anyone who leaves them.
import * as THREE from 'three';
import { STREETS, centre, walkOff, HIGH } from './layout.js';
import { heightAt } from './nature.js';

// A line you can travel along: evenly spaced points, with position and heading at any distance.
export class Way {
  constructor(pts, loop = false) {
    const p = loop ? [...pts, pts[0]] : pts, STEP = 0.35; let len = 0; const cum = [0];
    for (let i = 1; i < p.length; i++) cum.push((len += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])));
    this.len = len; this.loop = loop; const n = (this.n = Math.max(2, Math.ceil(len / STEP))); this.step = len / n; this.p = new Float32Array((n + 1) * 2);
    for (let i = 0, j = 0; i <= n; i++) { const s = Math.min(len, i * this.step); while (j < p.length - 2 && cum[j + 1] < s) j++; const u = (s - cum[j]) / (cum[j + 1] - cum[j] || 1); this.p[i * 2] = p[j][0] + (p[j + 1][0] - p[j][0]) * u; this.p[i * 2 + 1] = p[j][1] + (p[j + 1][1] - p[j][1]) * u; }
  }
  at(s, out = {}) {
    if (this.loop) s = ((s % this.len) + this.len) % this.len;
    const q = Math.max(0, Math.min(this.n - 1e-4, s / this.step)), i = q | 0, u = q - i, P = this.p, over = this.loop ? 0 : s < 0 ? s : s > this.len ? s - this.len : 0;
    const dx = P[i * 2 + 2] - P[i * 2], dz = P[i * 2 + 3] - P[i * 2 + 1], l = Math.hypot(dx, dz) || 1;
    out.x = P[i * 2] + dx * u + (dx / l) * over; out.z = P[i * 2 + 1] + dz * u + (dz / l) * over; out.ry = Math.atan2(dx, dz); return out;
  }
  nearest(x, z) { let b = 1e9, s = 0; for (let i = 0; i <= this.n; i++) { const d = (this.p[i * 2] - x) ** 2 + (this.p[i * 2 + 1] - z) ** 2; if (d < b) { b = d; s = i * this.step; } } return { s, d: Math.sqrt(b) }; }
}
// Round every corner of a polyline, so nobody ever turns on the spot.
export function rounded(pts, r, loop = false) {
  const out = [], n = pts.length;
  for (let i = 0; i < n; i++) {
    if (!loop && (i === 0 || i === n - 1)) { out.push(pts[i]); continue; }
    const a = pts[(i + n - 1) % n], b = pts[i], c = pts[(i + 1) % n], la = Math.hypot(a[0] - b[0], a[1] - b[1]), lc = Math.hypot(c[0] - b[0], c[1] - b[1]);
    if (la < 1e-3 || lc < 1e-3) continue;
    const ra = Math.min(r, la * 0.48), rc = Math.min(r, lc * 0.48), A = [b[0] + ((a[0] - b[0]) * ra) / la, b[1] + ((a[1] - b[1]) * ra) / la], D = [b[0] + ((c[0] - b[0]) * rc) / lc, b[1] + ((c[1] - b[1]) * rc) / lc];
    const turn = Math.abs(((a[0] - b[0]) * (c[1] - b[1]) - (a[1] - b[1]) * (c[0] - b[0])) / (la * lc)); if (turn < 0.03) { out.push(b); continue; }
    for (let k = 0; k <= 6; k++) { const u = k / 6, v = 1 - u; out.push([A[0] * v * v + 2 * b[0] * u * v + D[0] * u * u, A[1] * v * v + 2 * b[1] * u * v + D[1] * u * u]); }
  }
  return out;
}

// ---- Junctions and the streets between them ----
const point = (s, t) => (s.dir === 'x' ? [t, centre(s, t)] : [centre(s, t), t]);
const nodes = [], arms = []; // arms: one per direction of travel
const cross = STREETS.map(() => []);
STREETS.forEach((v, vi) => STREETS.forEach((h, hi) => {
  if (v.dir !== 'z' || h.dir !== 'x') return;
  let x = v.at, z = h.at; for (let i = 0; i < 8; i++) { z = centre(h, x); x = centre(v, z); }
  if (x < h.a - 6 || x > h.b + 6 || z < v.a - 6 || z > v.b + 6) return;
  const n = { id: nodes.length, x, z, out: [], busy: null, stub: false }; nodes.push(n); cross[vi].push([z, n]); cross[hi].push([x, n]);
}));
STREETS.forEach((s, si) => {
  const stops = cross[si].sort((a, b) => a[0] - b[0]).slice(), end = (t) => { const [x, z] = point(s, t), n = { id: nodes.length, x, z, out: [], busy: null, stub: true }; nodes.push(n); return [t, n]; };
  const a = si === 5 ? 19 : s.a, b = si === 1 ? -31 : s.b, a2 = si === 2 ? 31 : a; // three streets end at the square
  if (stops[0][0] - a2 > 5) stops.unshift(end(a2)); if (b - stops[stops.length - 1][0] > 5) stops.push(end(b));
  for (let i = 1; i < stops.length; i++) for (const [p, q] of [[stops[i - 1], stops[i]], [stops[i], stops[i - 1]]]) {
    const arm = { s, t0: p[0], t1: q[0], from: p[1], to: q[1], w: s.w, stub: p[1].stub || q[1].stub }; p[1].out.push(arm); arms.push(arm);
  }
});
arms.forEach((a) => { a.back = arms.find((b) => b.from === a.to && b.to === a.from && b.s === a.s); });
// Points of an arm, `off` metres to the right of its centre line, from t0+cut0 to t1-cut1.
const side = (arm, off, cut0, cut1) => { const d = Math.sign(arm.t1 - arm.t0), out = [], a = arm.t0 + d * cut0, b = arm.t1 - d * cut1, n = Math.max(2, Math.ceil(Math.abs(b - a) / 1.2)), o = off * (arm.s.dir === 'x' ? d : -d); for (let i = 0; i <= n; i++) { const [x, z] = point(arm.s, a + ((b - a) * i) / n); out.push(arm.s.dir === 'x' ? [x, z + o] : [x + o, z]); } return out; };
const meet = (p, d, q, e) => { const k = d[0] * e[1] - d[1] * e[0]; if (Math.abs(k) < 0.25) return null; const u = ((q[0] - p[0]) * e[1] - (q[1] - p[1]) * e[0]) / k; return [p[0] + d[0] * u, p[1] + d[1] * u]; };
const dir = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };

// ---- Pavements: a closed walk round every block, keeping the houses on the right. Nobody ever has to cross a street. ----
export const carOff = (s) => (s.at === HIGH && s.dir === 'x' ? 1.35 : 1);
const angle = (v) => Math.atan2(v[1], v[0]);
export const PAVEMENTS = [];
{
  const heading = (arm) => { const d = Math.sign(arm.t1 - arm.t0); return dir(point(arm.s, arm.t0), point(arm.s, arm.t0 + d * 3)); };
  const next = (arm) => { // first street on the right
    if (arm.to.stub) return arm.back;
    const h = heading(arm.back), a0 = angle([-h[0], -h[1]]); let best = null, bt = -9;
    for (const o of arm.to.out) { if (o === arm.back) continue; let t = angle(heading(o)) - a0; while (t > Math.PI) t -= 2 * Math.PI; while (t < -Math.PI) t += 2 * Math.PI; if (t > bt) { bt = t; best = o; } } // z points down, so a right turn is a positive angle
    return best || arm.back;
  };
  const seen = new Set();
  for (const first of arms) {
    if (seen.has(first)) continue;
    const pts = []; let arm = first;
    do {
      seen.add(arm); const nx = next(arm), off = walkOff(arm.s), cut = 6.5;
      const mine = side(arm, off, arm.from.stub ? 3 : cut, arm.to.stub ? 3 : cut); pts.push(...mine);
      if (arm.to.stub) pts.push(side(arm, off, 0, 0).pop(), side(nx, off, 0, 0)[0]); // round the end of a street
      if (!arm.to.stub) {
        const his = side(nx, walkOff(nx.s), cut, cut), d = dir(mine[mine.length - 2], mine[mine.length - 1]), e = dir(his[0], his[1]), P = meet(mine[mine.length - 1], d, his[0], e);
        if (P) pts.push(P);
      }
      arm = nx;
    } while (arm !== first);
    PAVEMENTS.push(new Way(rounded(pts, 2.2, true), true));
  }
}

// ---- Lanes: right-hand traffic on every street that leads somewhere ----
export const LANES = arms.filter((a) => !a.stub).map((arm) => ({ arm, way: new Way(side(arm, carOff(arm.s), 6, 6)), turns: [] }));
export const JUNCTIONS = nodes;
for (const l of LANES) for (const m of LANES) {
  if (m.arm.from !== l.arm.to || m.arm === l.arm.back) continue;
  const A = l.way.at(l.way.len), B = m.way.at(0), a = [A.x, A.z], b = [B.x, B.z], P = meet(a, [Math.sin(A.ry), Math.cos(A.ry)], b, [Math.sin(B.ry), Math.cos(B.ry)]) || [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], pts = [];
  for (let i = 0; i <= 20; i++) { const u = i / 20, v = 1 - u; const h = [0, 1].map((e) => a[e] + (P[e] - a[e]) * 0.88), g = [0, 1].map((e) => b[e] + (P[e] - b[e]) * 0.88); pts.push([0, 1].map((e) => a[e] * v ** 3 + 3 * h[e] * u * v * v + 3 * g[e] * u * u * v + b[e] * u ** 3)); }
  l.turns.push({ to: m, way: new Way(pts), node: l.arm.to });
}

export const pavementNear = (x, z) => { let b = null; for (const way of PAVEMENTS) { const q = way.nearest(x, z); if (!b || q.d < b.d) b = { way, ...q }; } return b; };
export const inTown = (x, z, m = 0) => Math.pow(Math.abs(x) / (94 - m), 2.38) + Math.pow(Math.abs(z - 1) / (89 - m), 2.38) < 1; // inside the railway

// ---- What is solid: tallest thing on every half metre, whose it is, and where a body fits ----
const RES = 0.5, N = 480, ix = (v) => Math.round(v / RES) + N / 2;
export function buildSolid(crowds, models, extra = []) {
  const top = new Float32Array(N * N), who = new Uint16Array(N * N), wall = new Uint8Array(N * N), names = [null], v = new THREE.Vector3(), M = new THREE.Matrix4();
  const mark = (id, x, z, y, solid) => { const X = ix(x), Z = ix(z); if (X < 0 || Z < 0 || X >= N || Z >= N) return; const k = Z * N + X; if (y > top[k]) { top[k] = y; who[k] = id; } if (solid) wall[k] = 1; };
  const sample = (geo, m, R, out) => { // visits every spot of every face, R apart
    const P = geo.attributes.position, I = geo.index, q = new Float32Array(P.count * 3);
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(m); q[i * 3] = v.x; q[i * 3 + 1] = v.y; q[i * 3 + 2] = v.z; }
    for (let t = 0; t < I.count; t += 3) {
      const a = I.getX(t) * 3, b = I.getX(t + 1) * 3, c = I.getX(t + 2) * 3, hi = Math.max(q[a + 1], q[b + 1], q[c + 1]), lo = Math.min(q[a + 1], q[b + 1], q[c + 1]); if (hi < 0.25) continue;
      const n = Math.max(1, Math.ceil(Math.max(Math.hypot(q[a] - q[b], q[a + 2] - q[b + 2]), Math.hypot(q[b] - q[c], q[b + 2] - q[c + 2]), Math.hypot(q[a] - q[c], q[a + 2] - q[c + 2])) / R));
      for (let i = 0; i <= n; i++) for (let j = 0; j <= n - i; j++) { const u = i / n, w = j / n, s = 1 - u - w, y = q[a + 1] * s + q[b + 1] * u + q[c + 1] * w; out(q[a] * s + q[b] * u + q[c] * w, q[a + 2] * s + q[b + 2] * u + q[c + 2] * w, y, lo < 1.7 && hi > 0.45 && y > 0.3 && y < 1.9); }
    }
  };
  const stamp = (id, geo, m) => sample(geo, m, RES * 0.8, (x, z, y, w) => mark(id, x, z, y, w));
  const I4 = new THREE.Matrix4(), G = 0.2; // copies of one model are sampled once, then laid down as points
  const points = (geo) => { const cells = new Map(); sample(geo, I4, G, (x, z, y, w) => { const k = Math.round(x / G) * 4096 + Math.round(z / G), c = cells.get(k); if (!c) cells.set(k, [x, y, z, w]); else { if (y > c[1]) c[1] = y; if (w && !c[3]) { c[0] = x; c[2] = z; c[3] = true; } } }); return [...cells.values()]; };
  for (const c of crowds) {
    if (/forest|bank|person/.test(c.name)) continue;
    const pts = points(c.lo.geometry);
    for (let i = 0; i < c.n; i++) { M.fromArray(c.m, i * 16); names.push({ name: c.name, i, x: M.elements[12], z: M.elements[14] }); const id = names.length - 1; for (const p of pts) { v.set(p[0], p[1], p[2]).applyMatrix4(M); mark(id, v.x, v.z, v.y, p[3]); } }
  }
  for (const m of models) { m.lo.updateMatrixWorld(); names.push({ name: m.name, x: m.c.x, z: m.c.z }); stamp(names.length - 1, m.lo.geometry, m.lo.matrixWorld); }
  for (const [name, o] of extra) { o.updateWorldMatrix(true, false); const c = new THREE.Box3().setFromObject(o).getCenter(v); names.push({ name, x: c.x, z: c.z }); stamp(names.length - 1, o.geometry, o.matrixWorld); }
  const shut = new Uint8Array(N * N); // walls plus room for shoulders
  for (let z = 1; z < N - 1; z++) for (let x = 1; x < N - 1; x++) { const k = z * N + x; shut[k] = wall[k] || wall[k - 1] || wall[k + 1] || wall[k - N] || wall[k + N] || !inTown((x - N / 2) * RES, (z - N / 2) * RES) ? 1 : 0; }
  const cell = (x, z) => { const X = ix(x), Z = ix(z); return X < 1 || Z < 1 || X >= N - 1 || Z >= N - 1 ? -1 : Z * N + X; };
  const topAt = (x, z) => { const k = cell(x, z); return k < 0 ? heightAt(x, z) : Math.max(top[k], 0); };
  const open = (x, z) => { const k = cell(x, z); return k >= 0 && !shut[k]; };
  // Ground you can walk away from: everything joined to the High Street. A nook between fences is open but not free.
  const joined = new Uint8Array(N * N), todo = [cell(9, 46)]; while (todo.length) { const k = todo.pop(); if (k < N || k >= N * N - N || joined[k] || shut[k]) continue; joined[k] = 1; todo.push(k + 1, k - 1, k + N, k - N); }
  const free = (x, z) => { const k = cell(x, z); return k >= 0 && !!joined[k]; };
  // Shortest way round everything solid (A*), then straightened and its corners rounded. null when there is none.
  function route(x0, z0, x1, z1, lead, tail = []) { // lead: a first step straight ahead; tail: last steps
    const free = (k0) => { if (!shut[k0]) return k0; const seen = new Set([k0]), q = [k0]; while (q.length && seen.size < 6000) { const k = q.shift(); if (!shut[k]) return k; for (const d of [1, -1, N, -N]) if (!seen.has(k + d) && k + d > N && k + d < N * N - N) { seen.add(k + d); q.push(k + d); } } return -1; };
    let a = cell(x0, z0), b = cell(x1, z1); if (a < 0 || b < 0) return null; a = free(a); b = free(b); if (a < 0 || b < 0) return null;
    const bx = b % N, bz = (b / N) | 0, g = new Map([[a, 0]]), from = new Map(), heap = [[0, a]], h = (k) => { const dx = Math.abs((k % N) - bx), dz = Math.abs(((k / N) | 0) - bz); return Math.max(dx, dz) + 0.414 * Math.min(dx, dz); };
    const push = (e) => { let i = heap.push(e) - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
    const pop = () => { const r = heap[0], e = heap.pop(); if (heap.length) { heap[0] = e; let i = 0; for (;;) { let c = i * 2 + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[i][0] <= heap[c][0]) break; [heap[c], heap[i]] = [heap[i], heap[c]]; i = c; } } return r; };
    let done = false, guard = 0;
    while (heap.length && guard++ < 60000) {
      const [f, k] = pop(), gk = g.get(k); if (k === b) { done = true; break; } if (f > gk + h(k) + 1e-6) continue;
      for (const [d, w] of [[1, 1], [-1, 1], [N, 1], [-N, 1], [N + 1, 1.414], [N - 1, 1.414], [-N + 1, 1.414], [-N - 1, 1.414]]) {
        const m = k + d; if (shut[m] || (w > 1 && (shut[k + (d % N === 1 || d % N === -(N - 1) ? 1 : -1)] && shut[k + (d > 0 ? N : -N)]))) continue;
        const v2 = gk + w; if (v2 < (g.get(m) ?? 1e9)) { g.set(m, v2); from.set(m, k); push([v2 + h(m), m]); }
      }
    }
    if (!done) return null;
    const P = (k) => [((k % N) - N / 2) * RES, (((k / N) | 0) - N / 2) * RES], raw = [b]; let k = b; while (from.has(k)) raw.push((k = from.get(k))); raw.reverse();
    const pts = lead && open(...lead) ? [[x0, z0], lead] : [[x0, z0]]; let i = 0;
    while (i < raw.length - 1) { let j = Math.min(raw.length - 1, i + 60); for (; j > i + 1; j--) { const p = P(raw[i]), q = P(raw[j]), n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 0.25); let ok = true; for (let u = 0; u <= n && ok; u++) ok = open(p[0] + ((q[0] - p[0]) * u) / n, p[1] + ((q[1] - p[1]) * u) / n); if (ok) break; } i = j; pts.push(P(raw[i])); }
    if (!shut[cell(x1, z1)]) pts.push([x1, z1]);
    pts.push(...tail); return rounded(pts.filter((p, q) => !q || Math.hypot(p[0] - pts[q - 1][0], p[1] - pts[q - 1][1]) > 0.3), 1.6);
  }
  // First thing a ray meets: { point, who } — a building, a prop, the snow or a mountain.
  function hit(o, d, far = 700) {
    const p = new THREE.Vector3(); let last = 0;
    for (let s = 0; s < far; s += Math.max(0.25, Math.min(3, (p.y - 24) * 0.5 || 0.25))) { p.copy(o).addScaledVector(d, s); if (p.y > 60) { last = s; continue; } const y = topAt(p.x, p.z); if (p.y <= y) { const k = cell(p.x, p.z); return { point: p.clone(), who: k >= 0 && y > 0.3 ? names[who[k]] : null, last }; } last = s; }
    return null;
  }
  return { topAt, open, free, route, hit, names, whoAt: (x, z) => { const k = cell(x, z); return k < 0 ? null : names[who[k]]; }, wallAt: (x, z) => { const k = cell(x, z); return k < 0 || !!wall[k]; } };
}
