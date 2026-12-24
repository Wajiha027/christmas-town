// The modelling kit: rounded primitives, a merging builder, and the one shared material.
import * as THREE from 'three';

export const rng = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

export const C = {
  snow: '#f1f6fd', trim: '#f7faff', ice: '#c4dcf2',
  red: '#a3202f', teal: '#12787c', sky: '#5aa6d8', mustard: '#dda021', green: '#3c7d4a', orange: '#dd6b2c',
  berry: '#9b1c32', slate: '#4a566b', stone: '#8d99ac', stoneDark: '#66728a',
  log: '#8a5a3a', logDark: '#6d4329', logEnd: '#d3a676', wood: '#7a4c30', gold: '#e8b33a',
  pine: '#1f5a43', pineDark: '#174636', glow: '#ffc05c', brick: '#8f4038', iron: '#2c3444', skin: '#e8b48f',
};
export const PAINT = [C.red, C.teal, C.sky, C.mustard, C.green, C.orange];
export const BULBS = ['#ffd27a', '#ff4a4a', '#54d86a', '#58a8ff'];

const BULB = 1.5; // soft: the colour shows, the bulb never burns white

export const wob = (x, z, s = 0) =>
  Math.sin(x * 1.31 + s) * Math.cos(z * 1.17 + s * 1.7) * 0.6 + Math.sin(x * 2.7 - z * 1.9 + s * 2.3) * 0.4;

const indexed = (pos, idx, nor) => {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  if (nor) g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  else g.computeVertexNormals();
  return g;
};

// While lod.low is on, the same builders return light versions for the distant copies.
export const lod = { low: false };
const few = (n, min) => (lod.low ? Math.max(min, Math.round(n * 0.55)) : n);

// Small box with bevelled, soft-shaded edges (44 triangles). plate = no back, for things fixed to walls.
export function chip(w, h, d, r = 0.05, plate = false) {
  if (lod.low) {
    if ([w, h, d].sort((a, b) => a - b)[1] < 0.1) return null; // thinner than a pixel from afar
    const g = new THREE.BoxGeometry(w, h, d);
    if (plate) g.setIndex(Array.from(g.index.array).slice(0, 30));
    return g;
  }
  const H = [w / 2, h / 2, d / 2];
  r = Math.min(r, H[0] * 0.9, H[1] * 0.9, H[2] * 0.9);
  const pos = [], nor = [], idx = [];
  const id = (sx, sy, sz, a) => (((sx > 0) * 4 + (sy > 0) * 2 + (sz > 0) * 1) * 3 + a);
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) {
    const s = [sx, sy, sz];
    for (let a = 0; a < 3; a++) {
      for (let b = 0; b < 3; b++) { pos.push(s[b] * (H[b] - (a === b ? 0 : r))); nor.push(a === b ? s[b] : 0); }
    }
  }
  const P = (i) => [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]];
  const tri = (a, b, c) => {
    const A = P(a), B = P(b), D = P(c);
    if (plate && Math.max(A[2], B[2], D[2]) <= -H[2] + r + 1e-6) return;
    const u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], v = [D[0] - A[0], D[1] - A[1], D[2] - A[2]];
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const m = [0, 1, 2].map((q) => nor[a * 3 + q] + nor[b * 3 + q] + nor[c * 3 + q]);
    if (n[0] * m[0] + n[1] * m[1] + n[2] * m[2] < 0) idx.push(a, c, b); else idx.push(a, b, c);
  };
  const quad = (a, b, c, e) => { tri(a, b, c); tri(b, e, c); };
  for (let a = 0; a < 3; a++) {
    const u = (a + 1) % 3, v = (a + 2) % 3;
    const S = (sa, su, sv) => { const s = []; s[a] = sa; s[u] = su; s[v] = sv; return s; };
    for (const sa of [-1, 1]) {
      const f = (su, sv) => id(...S(sa, su, sv), a);
      quad(f(-1, -1), f(1, -1), f(-1, 1), f(1, 1));
      for (const su of [-1, 1]) quad(f(su, -1), f(su, 1), id(...S(sa, su, -1), u), id(...S(sa, su, 1), u));
    }
  }
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) tri(id(sx, sy, sz, 0), id(sx, sy, sz, 1), id(sx, sy, sz, 2));
  return indexed(pos, idx, nor);
}

// Properly rounded box with controllable subdivision, welded so it can be bent and re-shaded.
export function softBox(w, h, d, r, { k = 2, nx = 1, ny = 1, nz = 1 } = {}) {
  if (lod.low && Math.max(w, h, d) < 1.1) return chip(w, h, d);
  if (lod.low) { k = 1; nx = Math.ceil(nx / 2); nz = Math.ceil(nz / 2); }
  const H = [w / 2, h / 2, d / 2], N = [nx, ny, nz];
  r = Math.min(r, H[0], H[1], H[2]);
  const ax = H.map((half, a) => {
    const o = [];
    for (let i = 0; i < k; i++) o.push(-half + r - r * Math.tan((Math.PI / 4) * (1 - i / k)));
    for (let i = 0; i <= N[a]; i++) o.push(-half + r + ((2 * half - 2 * r) * i) / N[a]);
    for (let i = 1; i <= k; i++) o.push(half - r + r * Math.tan((Math.PI / 4) * (i / k)));
    return o;
  });
  const pos = [], idx = [], map = new Map();
  const vert = (p) => {
    const key = p.map((v) => Math.round(v * 5000)).join();
    if (map.has(key)) return map.get(key);
    const inn = p.map((v, a) => Math.max(-(H[a] - r), Math.min(H[a] - r, v)));
    const dir = p.map((v, a) => v - inn[a]);
    const l = Math.hypot(...dir) || 1;
    pos.push(...inn.map((v, a) => v + (dir[a] / l) * r));
    map.set(key, pos.length / 3 - 1);
    return pos.length / 3 - 1;
  };
  for (let a = 0; a < 3; a++) {
    const u = (a + 1) % 3, v = (a + 2) % 3;
    for (const s of [-1, 1])
      for (let i = 0; i < ax[u].length - 1; i++) for (let j = 0; j < ax[v].length - 1; j++) {
        const q = (ii, jj) => { const p = []; p[a] = s * H[a]; p[u] = ax[u][ii]; p[v] = ax[v][jj]; return vert(p); };
        const A = q(i, j), B = q(i + 1, j), D = q(i + 1, j + 1), E = q(i, j + 1);
        if (s > 0) idx.push(A, B, D, A, D, E); else idx.push(A, D, B, A, E, D);
      }
  }
  return indexed(pos, idx);
}

export function deform(g, fn) {
  const p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); fn(v); p.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals();
  return g;
}

// Skin a stack of rings, top to bottom.
export function loft(rings, closeTop = false) {
  const n = rings[0].length, pos = [], idx = [];
  rings.forEach((r) => r.forEach((p) => pos.push(...p)));
  for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < n; j++) {
    const a = i * n + j, b = (i + 1) * n + j, c = i * n + ((j + 1) % n), d = (i + 1) * n + ((j + 1) % n);
    idx.push(a, c, b, c, d, b);
  }
  if (closeTop) for (let j = 1; j < n - 1; j++) idx.push(0, j + 1, j);
  return indexed(pos, idx);
}

export const cyl = (rt, rb, h, seg = 10, open = false) => new THREE.CylinderGeometry(rt, rb, h, few(seg, 4), 1, open);
export const ball = (r, d = 1) => {
  const g = new THREE.IcosahedronGeometry(r, lod.low && r < 0.4 ? 0 : d);
  g.setAttribute('normal', new THREE.Float32BufferAttribute(Array.from(g.attributes.position.array, (v) => v / r), 3));
  return g;
};
export const orb = (r, a = 12, b = 8) => new THREE.SphereGeometry(r, few(a, 6), few(b, 4));
export const bulbGeo = new THREE.OctahedronGeometry(1, 0);
export const ring = (R, r, a = 6, b = 14, arc = Math.PI * 2) => new THREE.TorusGeometry(R, r, few(a, 3), few(b, 7), arc);
export const lathe = (pts, seg = 12) => new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(p[0], p[1])), few(seg, 6));
export function archGeo(w, h, depth, bevel = 0.04) {
  const s = new THREE.Shape(), r = w / 2;
  s.moveTo(-r, 0); s.lineTo(r, 0); s.lineTo(r, h - r); s.absarc(0, h - r, r, 0, Math.PI, false); s.lineTo(-r, 0);
  return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: bevel > 0 && !lod.low, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 1, curveSegments: few(7, 4) });
}
export const tube = (pts, r, n = 24, seg = 5, closed = false) =>
  new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), closed), few(n, 4), r, few(seg, 3), closed);

const E = new THREE.Euler(0, 0, 0, 'YXZ'), Q = new THREE.Quaternion();
export function mtx(o) {
  E.set(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ');
  const s = o.s ?? 1;
  return new THREE.Matrix4().compose(
    new THREE.Vector3(o.x || 0, o.y || 0, o.z || 0), Q.setFromEuler(E),
    new THREE.Vector3(o.sx ?? s, o.sy ?? s, o.sz ?? s));
}

// Materials that are never bare timber: snow, stone, brick, metal, glass, greenery, logs, lights.
const NOT_WOOD = new Set([C.snow, C.stone, C.stoneDark, C.glow, C.ice, C.iron, C.gold, C.slate, C.brick, C.pine, C.pineDark, C.berry, C.log, C.logDark, C.logEnd,
  '#a3aec0', '#8794a9', '#b2bccc', '#5a4238', '#54352c', '#27543f', '#3e5577', '#b0573d', '#23242b', '#ffd58c', '#99663f', '#fff7e8', ...BULBS]);
const GLASS = new Set([C.glow, '#ffd58c', '#ffeab8']);
const UPRIGHT = 0.02;

// tint: 1 = painted with the instance colour, 2 = instance accent colour. glow: emissive strength. tw: twinkle phase.
// A building is a sequence of blocks. begin() starts one; every next() opens a new block with its own landing time.
export class Kit {
  constructor(seed = 1) {
    this.p = []; this.n = []; this.c = []; this.m = []; this.i = []; this.b = []; this.q = []; // q: which part each vertex came from, for scripts/check-blocks.mjs
    this.mx = new THREE.Matrix4(); this.r = rng(seed); this.O = null; // O: where the whole model stands in town
    this.building = false; this.t0 = 0; this.now = -1000; this.clock = 0; this.H = 0; this.gap = 0.1; this.paintAt = 0; this.late = []; this.panels = [];
    this.planes = new Map(); this.part = 0; this.stuck = []; // parts settle() found no free place for
  }
  begin({ t0 = 0, H = 15, gap = 0.1, wood = true } = {}) { Object.assign(this, { building: true, wood, t0, H, gap, now: 0, clock: 0 }); return this; }
  next(gap = this.gap) { if (this.building) this.now = this.clock = this.clock + gap; return this.now; }
  as(t, fn) { const was = this.now; if (this.building) this.now = t; fn(this); this.now = was; return this; }
  // All timber is up: fade in the paint, then hang the lights and set out the presents.
  paint(fn) {
    if (!this.building) { fn?.(this); return this; }
    const here = this.mx;
    this.paintAt = this.clock + DROP + 0.1; this.clock = this.paintAt + 0.75;
    const n = this.late.length, from = this.clock;
    this.late.forEach(([mx, a], i) => { this.now = from + (0.45 * i) / n; this.mx = mx; this.hang(...a); });
    this.mx = here; this.now = this.clock = from + 0.45;
    this.late = [];
    if (fn) { this.next(0.08); fn(this); }
    return this;
  }
  world() { return this.O ? this.O.clone().multiply(this.mx) : this.mx.clone(); }
  at(o, fn) {
    const prev = this.mx;
    this.mx = prev.clone().multiply(mtx(o)); fn(this); this.mx = prev;
    return this;
  }
  // Two flat faces must never share a plane, at rest or while one slides down past the other.
  // Every flat face is remembered; a part that would coincide with one is moved over by 8.5 mm. (Two faces need 4 mm
  // between them to be told apart from the farthest camera; copies are scaled down to 0.7, so 7.5 mm is kept free here.)
  settle(P, I, n, M) {
    if (n > 6000) return null;
    const v = [], faces = new Map(), t = new THREE.Vector3();
    for (let i = 0; i < P.count; i++) { t.fromBufferAttribute(P, i).applyMatrix4(M); v.push(t.x, t.y, t.z); }
    for (let i = 0; i < n; i += 3) {
      const a = (I ? I.getX(i) : i) * 3, b = (I ? I.getX(i + 1) : i + 1) * 3, c = (I ? I.getX(i + 2) : i + 2) * 3;
      const ux = v[b] - v[a], uy = v[b + 1] - v[a + 1], uz = v[b + 2] - v[a + 2], wx = v[c] - v[a], wy = v[c + 1] - v[a + 1], wz = v[c + 2] - v[a + 2];
      let x = uy * wz - uz * wy, y = uz * wx - ux * wz, z = ux * wy - uy * wx; const l = Math.hypot(x, y, z); if (l < 1e-7) continue;
      const q = (x < -1e-5 * l || (Math.abs(x) <= 1e-5 * l && (y < -1e-5 * l || (Math.abs(y) <= 1e-5 * l && z < 0)))) ? -1 / l : 1 / l; x *= q; y *= q; z *= q;
      const d = x * v[a] + y * v[a + 1] + z * v[a + 2], key = Math.round(x * 100 + 0.01) * 40401 + Math.round(y * 100 + 0.01) * 201 + Math.round(z * 100 + 0.01) + Math.round(d * 2000) * 1e7;
      let f = faces.get(key); if (!f) faces.set(key, (f = { x, y, z, d, A: 0, lo: [1e9, 1e9, 1e9], hi: [-1e9, -1e9, -1e9], t: this.now, id: this.part }));
      f.A += l / 2;
      for (const o of [a, b, c]) for (let e = 0; e < 3; e++) { f.lo[e] = Math.min(f.lo[e], v[o + e]); f.hi[e] = Math.max(f.hi[e], v[o + e]); }
    }
    const list = [...faces.values()].filter((f) => f.A > 0.0003), s = [0, 0, 0], tries = [0, 0, 0], W = 0.01, FREE = 0.0075, STEP = 0.0085;
    const nk = (f) => Math.round(f.x * 100 + 0.01) * 40401 + Math.round(f.y * 100 + 0.01) * 201 + Math.round(f.z * 100 + 0.01);
    const clash = () => {
      for (const f of list) {
        const d = f.d + f.x * s[0] + f.y * s[1] + f.z * s[2], ax = [Math.abs(f.x), Math.abs(f.y), Math.abs(f.z)], dom = ax[0] > ax[1] ? (ax[0] > ax[2] ? 0 : 2) : ax[1] > ax[2] ? 1 : 2;
        if (ax[1] > 0.999 && Math.abs(d) < FREE) return 1; // the ground itself
        const row = this.planes.get(nk(f)); if (!row) continue;
        const bk = Math.round(d / W);
        for (let q = bk - 1; q <= bk + 1; q++) for (const g of row.get(q) || []) {
          if (Math.abs(g.d - d) > FREE) continue;
          let hit = true;
          for (let e = 0; e < 3 && hit; e++) {
            let ov = Math.min(f.hi[e] + s[e], g.hi[e]) - Math.max(f.lo[e] + s[e], g.lo[e]);
            if (e === 1 && ax[1] < UPRIGHT && f.t !== g.t) ov = f.t > g.t ? g.hi[1] - f.lo[1] - s[1] : f.hi[1] + s[1] - g.lo[1];
            if (ov < (e === dom ? -0.02 : 0.003)) hit = false;
          }
          if (hit) return dom;
        }
      }
      return -1;
    };
    for (let k = 0; k < 60; k++) { const e = clash(); if (e < 0) break; const c = ++tries[e]; s[e] = STEP * Math.ceil(c / 2) * (c % 2 ? 1 : -1); }
    if (clash() >= 0) this.stuck.push([this.part, s.map((q) => +q.toFixed(3)).join(), n]);
    for (const f of list) {
      const d = f.d + f.x * s[0] + f.y * s[1] + f.z * s[2], key = nk(f); let row = this.planes.get(key); if (!row) this.planes.set(key, (row = new Map()));
      const b = Math.round(d / W); if (!row.has(b)) row.set(b, []); f.d = d; for (let e = 0; e < 3; e++) { f.lo[e] += s[e]; f.hi[e] += s[e]; } row.get(b).push(f);
    }
    return s;
  }
  add(g, color, o = {}) {
    if (!g) return this;
    const M = this.mx.clone().multiply(mtx(o)), P = g.attributes.position, G = g.attributes.normal, I = g.index, n = I ? I.count : P.count;
    this.part++;
    const s = this.settle(P, I, n, M); if (s) { M.elements[12] += s[0]; M.elements[13] += s[1]; M.elements[14] += s[2]; }
    if (this.O) M.premultiply(this.O);
    const N = new THREE.Matrix3().getNormalMatrix(M);
    const flip = M.determinant() < 0, base = this.p.length / 3, v = new THREE.Vector3(), col = new THREE.Color(color);
    const raw = this.building && this.wood && !(typeof color === 'string' && NOT_WOOD.has(color)) && !o.finished ? 1 : 0, tw = o.tw || (GLASS.has(color) ? -1 : 0);
    if (o.jit) col.multiplyScalar(1 + (this.r() - 0.5) * o.jit);
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i).applyMatrix4(M); this.p.push(v.x, v.y, v.z);
      v.fromBufferAttribute(G, i).applyMatrix3(N).normalize(); this.n.push(v.x, v.y, v.z);
      this.c.push(col.r, col.g, col.b);
      this.m.push(o.tint || 0, o.glow || 0, tw);
      this.b.push(this.now, raw); this.q.push(this.part);
    }
    for (let i = 0; i < n; i += 3) {
      const a = I ? I.getX(i) : i, b = I ? I.getX(i + 1) : i + 1, c = I ? I.getX(i + 2) : i + 2;
      this.i.push(base + a, base + (flip ? c : b), base + (flip ? b : c));
    }
    return this;
  }
  bulb(...a) { if (this.building) this.late.push([this.mx.clone(), a]); else this.hang(...a); return this; }
  hang(x, y, z, i, r = 0.085, glow = BULB) {
    return this.add(bulbGeo, BULBS[i % BULBS.length], { x, y, z, s: r, glow, tw: 0.05 + ((i * 0.618 + x * 0.37) % 1 + 1) % 1 * 0.95 });
  }
  // A single object that comes down in one piece.
  whole(H = 14, t0 = 0) { this.H = H; this.t0 = t0; this.b = this.b.map(() => 0); this.building = true; return this; }
  get done() { return this.t0 + this.clock + DROP; }
  geo() {
    const g = new THREE.BufferGeometry(), nv = this.p.length / 3, b = new Float32Array(nv * 4);
    for (let i = 0; i < nv; i++) { b[i * 4] = this.b[i * 2] + this.t0; b[i * 4 + 1] = this.b[i * 2 + 1]; b[i * 4 + 2] = this.H; b[i * 4 + 3] = this.paintAt + this.t0; }
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setAttribute('aMat', new THREE.Float32BufferAttribute(this.m, 3));
    g.setAttribute('aBuild', new THREE.BufferAttribute(b, 4));
    g.setIndex(this.i); g.userData.part = this.q; g.userData.stuck = this.stuck;
    this.planes = new Map();
    return g;
  }
  mesh() {
    const m = new THREE.Mesh(this.geo(), mat);
    m.castShadow = m.receiveShadow = true; m.customDepthMaterial = depthMat;
    return m;
  }
}

export const DROP = 0.85; // seconds a block takes to come down
export const uTime = { value: 0 }, uBuild = { value: 1e4 }, uLights = { value: 1 };

// Falling happens in the vertex shader: straight down, one shared speed curve per building, so blocks can never overtake
// each other. Blocks come out of an invisible level ceiling (height H) instead of popping into view.
const FALL_PARS = `
  attribute vec4 aBuild; attribute vec2 iGo; uniform float uBuild; varying float vOver; float bHide;`;
const FALL = `
  { float T = uBuild - aBuild.x, sc = 1., bWalk = 0.; vOver = -1.; bHide = 0.;
    #ifdef USE_INSTANCING
      T -= iGo.x; sc = length(instanceMatrix[1].xyz);
      if (iGo.y > 0.) { // people walk to their places
        bWalk = 1.;
        float D = clamp(iGo.y / 3.6, 1.5, 7.), w = clamp(T / D, 0., 1.), e = w * w * (3. - 2. * w);
        if (T < 0.) bHide = 1.;
        transformed.z -= iGo.y * (1. - e) / sc; transformed.y += abs(sin(T * 8.)) * .07 * min(1., (1. - w) * 8.) * step(w, .999);
      }
    #endif
    if (aBuild.z > 0. && bWalk < .5) {
      if (T <= 0.) bHide = 1.;
      float k = clamp(T / ${DROP.toFixed(2)}, 0., 1.); float e = 1. - pow(1. - k * k, 1.6);
      if (k < 1.) {
        transformed.y += aBuild.z * (1. - e) / sc;
        vec4 q = vec4(transformed, 1.);
        #ifdef USE_INSTANCING
          q = instanceMatrix * q;
        #endif
        vOver = (modelMatrix * q).y - aBuild.z;
      }
    } }`;
const HIDE = '\n if (bHide > .5) gl_Position = vec4(0., 0., 2., 1.);';
const CLIP = '\n if (vOver > 0.) discard;';
function fall(sh) {
  sh.uniforms.uBuild = uBuild;
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>' + FALL_PARS)
    .replace('#include <begin_vertex>', '#include <begin_vertex>' + FALL).replace('#include <project_vertex>', '#include <project_vertex>' + HIDE);
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vOver;')
    .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>' + CLIP);
}
// Bare wood that fades into the finished colour. Used by the shared material and by the painted signs.
export function buildable(m, after) {
  m.onBeforeCompile = (sh) => {
    fall(sh); sh.uniforms.uTime = uTime; sh.uniforms.uLights = uLights;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
        varying float vPaint; varying float vTone;`)
      .replace('#include <project_vertex>', `#include <project_vertex>
        { float g = 0.;
        #ifdef USE_INSTANCING
          g = iGo.x;
        #endif
        vPaint = aBuild.y > .5 ? smoothstep(0., 1., (uBuild - g - aBuild.w) / .9) : 1.; vTone = .88 + .24 * fract(aBuild.x * 7.31); }`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vPaint; varying float vTone; uniform float uLights;')
      .replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb = mix(vec3(.62, .40, .21) * vTone, diffuseColor.rgb, vPaint);');
    after?.(sh);
  };
  return m;
}
export const mat = buildable(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, shadowSide: THREE.BackSide }), (sh) => {
  sh.vertexShader = sh.vertexShader
    .replace('#include <common>', `#include <common>
      attribute vec3 aMat; attribute vec3 iTint; attribute vec3 iAccent;
      uniform float uTime, uLights; varying float vGlow;`)
    .replace('#include <color_vertex>', `#include <color_vertex>
      #ifdef USE_INSTANCING
        if (aMat.x > 1.5) vColor.rgb *= iAccent; else if (aMat.x > .5) vColor.rgb *= iTint;
      #endif
      if (aMat.y > 0.) vColor.rgb = mix(aMat.z < 0. ? vec3(.10, .17, .27) : vColor.rgb * .6, vColor.rgb, uLights);
      vGlow = uLights * 1.5 * aMat.y * (aMat.z > 0. ? .8 + .2 * sin(uTime * 1.6 + aMat.z * 40.) : 1.);`);
  sh.fragmentShader = sh.fragmentShader
    .replace('#include <common>', '#include <common>\nvarying float vGlow;')
    .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += vColor.rgb * vGlow;');
});
export const depthMat = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide });
depthMat.onBeforeCompile = fall;

// list: [{x,y,z,ry,s,tint,accent}]
export function instances(geo, list, { cast = true, receive = true } = {}) {
  const n = list.length, g = geo.clone(), t = new Float32Array(n * 3), a = new Float32Array(n * 3), w = new Float32Array(n * 2), c = new THREE.Color();
  const mesh = new THREE.InstancedMesh(g, mat, n);
  list.forEach((o, i) => {
    mesh.setMatrixAt(i, mtx(o));
    c.set(o.tint || '#fff').toArray(t, i * 3);
    c.set(o.accent || '#fff').toArray(a, i * 3);
    w[i * 2] = o.start ?? -1000; w[i * 2 + 1] = o.walk ?? 0;
  });
  g.setAttribute('iGo', new THREE.InstancedBufferAttribute(w, 2));
  mesh.customDepthMaterial = depthMat;
  g.setAttribute('iTint', new THREE.InstancedBufferAttribute(t, 3));
  g.setAttribute('iAccent', new THREE.InstancedBufferAttribute(a, 3));
  mesh.castShadow = cast; mesh.receiveShadow = receive;
  mesh.computeBoundingSphere();
  return mesh;
}

// ---- Shared building parts -------------------------------------------------

export function snowPillow(w, d, t, seed = 0, n = 6, amp = 0.18) {
  return deform(softBox(w, t, d, t * 0.48, { k: 2, nx: n, nz: n }), (v) => {
    const l = wob(v.x, v.z, seed);
    if (v.y > 0) v.y += l * t * amp;
    v.x *= 1 + l * 0.02; v.z *= 1 + wob(v.z, v.x, seed + 3) * 0.02;
  });
}

// Gabled roof: ridge runs along z, slopes fall to +-x. y = eaves wall height.
export function gableRoof(k, w, d, y, rise, { over = 0.65, lo = 0.6, t = 0.62, seed = 1, lights = true, eaves = false, icicles = true, color = C.slate, trim = C.trim, back } = {}) {
  const m = rise / (w / 2), half = w / 2 + over, a = Math.atan(m), L = half / Math.cos(a), len = d + lo * 2, yr = y + rise + 0.1;
  // back(x): where a smaller roof runs into a bigger one behind it, its rear edge is cut along the valley
  const put = !back ? (...q) => k.add(...q) : (g, c, o = {}) => { if (g) k.add(g.applyMatrix4(mtx(o)) && fit(g), c); };
  const fit = (g) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const b = Math.min(len / 2 - 0.12, back(Math.abs(p.getX(i)))); p.setZ(i, b + ((p.getZ(i) + len / 2) / len) * (len / 2 - b)); } g.computeVertexNormals(); return g; };
  for (const s of [-1, 1]) {
    put(chip(L, 0.2, len, 0.06), color, { x: (s * half) / 2, y: yr - (half / 2) * m + 0.06, rz: -s * a });
    for (const e of back ? [1] : [-1, 1]) k.add(chip(L + 0.1, 0.34, 0.16, 0.05), trim, { x: (s * half) / 2, y: yr - (half / 2) * m + 0.02, z: (e * len) / 2, rz: -s * a });
    put(chip(0.14, 0.26, len, 0.05), trim, { x: s * (half + (back ? 0.09 : 0.02)), y: yr - half * m - 0.05 });
    if (icicles && !lod.low) for (let i = 0; i < len / 0.55; i++) if (k.r() < 0.7) {
      const h = 0.2 + k.r() * 0.45;
      k.add(cyl(0.055, 0.005, h, 4, true), C.ice, { x: s * (half + 0.05), y: yr - half * m - 0.1 - h / 2, z: -len / 2 + 0.3 + i * 0.55 });
    }
  }
  const T = t / Math.cos(a) * 0.86;
  const surf = (x, z) => yr - m * (Math.sqrt(x * x + 0.16) - 0.2) + T + 0.06 + wob(x * 0.8, z * 0.9, seed) * 0.09;
  put(deform(softBox(half * 2 + 0.22, T, len - 0.06, T * 0.46, { k: 2, nx: 14, nz: 8 }), (v) => {
    const e = Math.abs(v.x) / half, l = wob(v.x * 0.8, v.z * 0.9, seed);
    if (v.y > 0) v.y += l * 0.09; else { if (e > 0.85) v.y -= 0.1 + 0.1 * wob(v.z * 1.6, 0, seed); v.y -= (Math.min(1, (-2 * v.y) / T) * (0.2 * m - 0.07) * (back ? 1 : Math.min(1, e * 2.5))); } // the underside lies inside the roof boards, never along their top
    if (e > 0.85) v.x += Math.sign(v.x) * 0.1 * wob(v.z * 1.4, 1, seed);
    v.y += yr - m * (Math.sqrt(v.x * v.x + 0.16) - 0.2) + T / 2 + 0.06;
  }), C.snow);
  if (lights) for (const s of [-1, 1]) {
    const n = Math.round(L / 0.62);
    for (let i = s > 0 ? 0 : 1; i <= n; i++) k.bulb((s * half * i) / n, yr - (half * i * m) / n - 0.2, len / 2 + 0.21, i, 0.095);
  }
  // and along both eaves (eaves can be a test that leaves room for a front gable), hung just clear of the snow's edge so they can come straight down past it
  if (eaves) for (const s of [-1, 1]) { const n = Math.round(len / 0.62); for (let i = 1; i < n; i++) if (eaves === true || s > 0 || eaves(-len / 2 + (len * i) / n)) k.bulb(s * (half + 0.31), yr - half * m - 0.1, -len / 2 + (len * i) / n, i + (s > 0 ? 2 : 0), 0.085); }
  return surf;
}

export function planks(k, w, d, y0, y1, color, tint = 0, step = 0.44) {
  if (lod.low) step *= 2.5;
  const n = Math.max(1, Math.round((y1 - y0) / step)), h = (y1 - y0) / n;
  for (let i = 0; i < n; i++) k.add(chip(w, h * (lod.low ? 0.985 : 1.01), d, 0.055), color, { y: y0 + h * (i + 0.5), tint, jit: 0.07 });
}
export function gablePlanks(k, w, d, y, rise, color, tint = 0, step = 0.44, z = 0) {
  if (lod.low) step *= 2;
  const n = Math.max(2, Math.round(rise / step)), h = rise / n;
  for (let i = 0; i < n; i++) {
    const wb = w * (1 - i / n), wt = Math.max(0.02, w * (1 - (i + 1) / n));
    const g = chip(wb, h * (lod.low ? 0.985 : 1.01), d, 0.05); if (!g) continue;
    const p = g.attributes.position;
    for (let j = 0; j < p.count; j++) if (p.getY(j) > 0) p.setX(j, p.getX(j) * (wt / wb));
    k.add(g, color, { y: y + h * (i + 0.5), z, tint, jit: 0.07 });
  }
}

export const TH = 0.2; // wall thickness
// One storey: corner posts, then wall blocks one by one. at = window/door centres per side (0 front, 1 right, 2 back, 3 left).
export function storey(k, w, d, y0, y1, { at = {}, color = '#fff', tint = 1, step, sides = [2, 3, 1, 0], corners = [[-1, -1], [1, -1], [-1, 1], [1, 1]], post = C.trim, face } = {}) {
  for (const [x, z] of corners) { k.next(); k.add(chip(0.36, y1 - y0 - 0.008, 0.36, 0.06), post, { x: x * (w / 2 - 0.03), y: (y0 + y1) / 2, z: z * (d / 2 - 0.03) }); }
  for (const side of sides) {
    const len = side % 2 ? d : w, off = side % 2 ? w / 2 : d / 2, us = at[side] || [0];
    const cuts = [-len / 2 + 0.212, ...us.slice(1).map((u, i) => (u + us[i]) / 2), len / 2 - 0.212];
    us.forEach((_, i) => {
      const u0 = cuts[i] + 0.006, u1 = cuts[i + 1] - 0.006, t = k.next();
      k.panels.push({ side, off, u0, u1, y0, y1, t });
      k.at({ ry: (side * Math.PI) / 2 }, () => k.at({ x: (u0 + u1) / 2, z: off - TH / 2 }, () => { planks(k, u1 - u0, TH, y0 + 0.004, y1 - 0.004, color, tint, step); if (face) k.at({ z: TH / 2 }, () => face(k, u1 - u0, y0, y1)); }));
    });
  }
}
// Two gable ends facing +-z. sides: which house sides they are, for windows set into them.
export function gable(k, w, d, y, rise, { color = '#fff', tint = 1, step, ends = [-1, 1], sides = [0, 2], face } = {}) {
  for (const s of ends) {
    const t = k.next();
    k.panels.push({ side: sides[s > 0 ? 0 : 1], off: d / 2, u0: -w / 2, u1: w / 2, y0: y, y1: y + rise, t });
    gablePlanks(k, w, TH, y + 0.004, rise - (lod.low ? 0.3 : 0.13), color, tint, step, s * (d / 2 - TH / 2));
    if (face) k.at({ ry: s > 0 ? 0 : Math.PI }, () => k.at({ z: d / 2 }, () => face(k)));
  }
}
// A floor that closes the storey below and shows as a white band outside.
export const floor = (k, w, d, y, h = 0.24, out = 0.12, color = C.trim) => { k.next(); k.add(chip(w + out * 2, h - 0.008, d + out * 2, 0.07), color, { y }); };
export const panelTime = (k, side, off, u, y) => k.panels.findLast((p) => p.side === side && Math.abs(p.off - off) < 0.45 && u >= p.u0 - 0.2 && u <= p.u1 + 0.2 && y >= p.y0 - 0.3 && y <= p.y1)?.t;

export function stoneBase(k, w, d, h = 0.6, skirt = 1.9, lift = 0, amp = 0.18) {
  k.add(chip(w - 0.1, h - 0.02, d - 0.1, 0.05), C.stoneDark, { y: h / 2 - 0.02 });
  if (!lod.low) for (const [len, off, ry] of [[w, d / 2, 0], [w, d / 2, Math.PI], [d, w / 2, Math.PI / 2], [d, w / 2, -Math.PI / 2]])
    k.at({ ry }, () => {
      for (let x = -len / 2 - 0.1; x < len / 2;) {
        const l = Math.min(0.55 + k.r() * 0.6, len / 2 + 0.12 - x);
        if (l > 0.15) k.add(chip(l - 0.05, h * (0.92 + k.r() * 0.16), 0.3, 0.09, true), k.r() < 0.3 ? '#a3aec0' : C.stone, { x: x + l / 2, y: h / 2, z: off + 0.02, jit: 0.28 });
        x += l;
      }
    });
  k.add(snowPillow(w + skirt, d + 1.9, 0.62, w, 6, amp), C.snow, { y: lift - 0.02 - ((w * 0.137) % 0.02) });
}

export function cornerBoards(k, w, d, y0, y1, color = C.trim) {
  for (const x of [-1, 1]) for (const z of [-1, 1]) k.add(chip(0.3, y1 - y0, 0.3, 0.06), color, { x: (x * w) / 2, y: (y0 + y1) / 2, z: (z * d) / 2 });
}

// Window fixed to a wall facing +z; origin is the centre of the glass.
export function windowUnit(k, w = 0.95, h = 1.3, { shutters = true, frame = C.trim, shutterTint = 2, shutterColor = '#fff', box = false } = {}) {
  const t = 0.13;
  if (lod.low) { // white frame, lit glass, shutters, snowy sill
    k.add(chip(w + 0.28, h + 0.28, 0.12, 0, true), frame, { z: 0.06 });
    for (const s of [-1, 1]) k.add(chip(w / 2 - 0.05, h, 0.1, 0, true), C.glow, { x: s * (w / 4 + 0.02), z: 0.1, glow: 0.85 });
    if (shutters) for (const s of [-1, 1]) k.add(chip(w * 0.46, h + 0.24, 0.12, 0, true), new THREE.Color(shutterColor).multiplyScalar(0.85), { x: s * (w * 0.73 + t + 0.03), z: 0.06, tint: shutterTint });
    k.add(chip(w + 0.5, 0.2, 0.32, 0, true), C.snow, { y: -h / 2 - 0.1, z: 0.16 });
    return;
  }
  k.add(chip(w + 0.1, h + 0.1, 0.06, 0.01, true), C.glow, { z: 0.02, glow: 0.85 });
  for (const s of [-1, 1]) {
    k.add(chip(t, h + t * 2, 0.18, 0.04, true), frame, { x: s * (w / 2 + t / 2), z: 0.08 });
    k.add(chip(w, t, 0.18, 0.04, true), frame, { y: s * (h / 2 + t / 2), z: 0.08 });
    if (shutters) {
      const sw = w * 0.46, x = s * (w / 2 + t + sw / 2 + 0.03);
      k.add(chip(sw, h + 0.24, 0.12, 0.04, true), shutterColor, { x, z: 0.06, tint: shutterTint });
      if (!lod.low) for (const e of [-1, 1]) k.add(chip(sw * 0.62, h * 0.4, 0.06, 0.025, true), new THREE.Color(shutterColor).multiplyScalar(0.62), { x, y: e * h * 0.25, z: 0.13, tint: shutterTint });
    }
  }
  k.add(chip(0.07, h, 0.08, 0.02, true), frame, { z: 0.07 });
  k.add(chip(w, 0.07, 0.08, 0.02, true), frame, { y: h * 0.08, z: 0.07 });
  k.add(chip(w + 0.55, 0.13, 0.34, 0.05, true), frame, { y: -h / 2 - 0.18, z: 0.15 });
  k.add(chip(w + 0.46, 0.15, 0.3, 0.07, true), C.snow, { y: -h / 2 - 0.05, z: 0.18 });
  k.add(chip(w + 0.45, 0.14, 0.28, 0.05, true), frame, { y: h / 2 + 0.2, z: 0.1 });
  if (!lod.low) k.add(chip(w + 0.4, 0.13, 0.25, 0.06, true), C.snow, { y: h / 2 + 0.31, z: 0.11 });
  if (box) {
    k.add(chip(w + 0.3, 0.3, 0.34, 0.07), C.wood, { y: -h / 2 - 0.4, z: 0.28 });
    for (let i = 0; i < 5; i++) k.add(ball(0.17, 0), i % 2 ? C.pine : C.berry, { x: (i - 2) * w * 0.23, y: -h / 2 - 0.2, z: 0.32 });
  }
}

export function wreath(k, r = 0.32) {
  k.add(ring(r, r * 0.3, 5, 10), C.pine);
  if (lod.low) return;
  for (let i = 0; i < 5; i++) k.add(ball(r * 0.17, 0), C.berry, { x: Math.cos(i * 1.257) * r, y: Math.sin(i * 1.257) * r, z: r * 0.28 });
  for (const s of [-1, 1]) k.add(chip(r * 0.55, r * 0.34, 0.08, 0.03), '#d02a3f', { x: s * r * 0.26, y: -r, z: r * 0.3, rz: s * 0.5 });
}

export function lantern(k, s = 1) {
  if (lod.low) return void k.add(chip(0.3 * s, 0.4 * s, 0.3 * s), '#ffd58c', { glow: 1.7 });
  k.at({ s }, () => {
    k.add(chip(0.24, 0.34, 0.24, 0.05), '#ffd58c', { glow: 1.7 });
    k.add(cyl(0.05, 0.24, 0.16, 6), C.iron, { y: 0.24 });
    k.add(chip(0.3, 0.06, 0.3, 0.02), C.iron, { y: -0.19 });
    k.add(ball(0.14, 0), C.snow, { y: 0.32, sy: 0.6 });
  });
}

// Front door with frame, wreath, steps, lanterns. y=0 is the threshold.
export function doorUnit(k, { h = 2.15, w = 1.15, steps = 0.6, tint = 2, color = '#fff', lamps = true } = {}) {
  k.add(chip(w, h, 0.14, 0.03, true), color, { y: h / 2, z: 0.05, tint });
  for (const x of [-1, 1]) {
    if (!lod.low) k.add(chip(w * 0.32, h * 0.3, 0.06, 0.02, true), new THREE.Color(color).multiplyScalar(0.62), { x: x * w * 0.22, y: h * 0.23, z: 0.13, tint });
    k.add(chip(0.17, h + 0.12, 0.24, 0.05, true), C.trim, { x: x * (w / 2 + 0.08), y: h / 2, z: 0.1 });
    if (lamps) k.at({ x: x * (w / 2 + 0.45), y: h * 0.78, z: 0.26 }, () => lantern(k, 0.8));
  }
  k.add(chip(w + 0.55, 0.2, 0.32, 0.05, true), C.trim, { y: h + 0.1, z: 0.13 });
  k.add(ball(0.06, 0), C.gold, { x: w * 0.36, y: h * 0.45, z: 0.17 });
  k.at({ y: h * 0.7, z: 0.17 }, () => wreath(k, 0.27));
  if (steps) k.as(0, () => { for (let i = lod.low ? 2 : 0; i < 3; i++) k.add(chip(w + 0.7 + i * 0.35, steps / 3 + 0.02, 0.42, 0.06), C.stone, { y: -(steps / 3) * (i + 0.5), z: 0.36 + i * 0.36, jit: 0.15 }); });
}

// Little snow-topped gable over a door.
export function hood(k, w = 2.1, dep = 1.3, y = 2.5, posts = true, color = C.trim) {
  k.at({ y, z: dep / 2 + 0.2 }, () => { // stays clear of the floor band and window sills above
    gableRoof(k, w * 0.8, dep - 0.16, -0.08, 0.32, { over: 0.25, lo: 0.02, t: 0.24, lights: false, icicles: false, seed: 5 });
    k.add(chip(w * 0.86, 0.18, dep - 0.1, 0.05), color, { y: -0.04 });
  });
  if (posts) for (const s of [-1, 1]) k.add(cyl(0.09, 0.11, y, 7), color, { x: s * w * 0.38, y: y / 2 - 0.07, z: dep });
}

// surf(x, z) is the snow surface it stands on, so the brickwork is cut to the slope instead of sliding through it.
export function chimney(k, x, z, surf, y1, smoke, color = C.brick) {
  k.next(0.3);
  const y0 = Math.max(...[-0.46, 0.46].flatMap((a) => [-0.46, 0.46].map((b) => surf(x + a, z + b)))) + 0.12;
  const g = lod.low ? new THREE.BoxGeometry(0.9, 0.5, 0.9) : chip(0.9, 0.5, 0.9, 0.05), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) > 0 ? y0 + (p.getY(i) - 0.25) : surf(x + p.getX(i), z + p.getZ(i)) - (lod.low ? 0.04 : 0.05));
  g.computeVertexNormals(); k.add(g, color, { x, z });
  const n = lod.low ? 1 : Math.round((y1 - y0) / 0.32), h = (y1 - y0) / n;
  for (let i = 0; i < n; i++) k.add(chip(i % 2 ? 0.86 : 0.92, h, i % 2 ? 0.92 : 0.86, 0.06), color, { x, z, y: y0 + h * (i + 0.5), jit: 0.3 });
  k.add(chip(1.14, 0.2, 1.14, 0.06), C.stone, { x, z, y: y1 + 0.08 });
  k.add(softBox(1.1, 0.3, 1.1, 0.14), C.snow, { x, z, y: y1 + 0.3 });
  k.add(cyl(0.17, 0.2, 0.5, 8), '#b0573d', { x, z, y: y1 + 0.6 });
  k.add(cyl(0.12, 0.12, 0.52, 8), '#23242b', { x, z, y: y1 + 0.62 });
  if (smoke) smoke.push([x, y1 + 0.9, z]);
}
export const turned = (surf) => (x, z) => surf(-z, x); // same surface for a roof whose ridge runs along x

export function present(k, x, z, s = 0.7, c = C.berry, rib = '#fff', y = 0) {
  k.at({ x, y, z, ry: x * 3 + z }, () => {
    const h = s * (0.65 + ((x * 7.3 + z * 3.1) % 1 + 1) % 1 * 0.5), f = { finished: true };
    k.add(softBox(s, h, s, 0.06, { k: 1 }), c, { y: h / 2 + 0.01, ...f });
    k.add(chip(s * 1.04, h * 1.03, s * 0.18, 0.02), rib, { y: h / 2 + 0.012, ...f }); k.add(chip(s * 0.18, h * 1.05, s * 1.06, 0.02), rib, { y: h / 2 + 0.014, ...f });
    for (const q of [-1, 1]) k.add(ring(s * 0.15, s * 0.045, 4, 8), rib, { x: q * s * 0.13, y: h * 1.04 + s * 0.12, rz: q * 0.6, ...f });
  });
}

export function railing(k, len, h = 0.85, color = C.trim) {
  k.add(chip(len, 0.12, 0.14, 0.04), color, { y: h });
  k.add(chip(len, 0.1, 0.18, 0.045), C.snow, { y: h + 0.1 });
  k.add(chip(len, 0.09, 0.1, 0.03), color, { y: 0.12 });
  const n = Math.round(len / 0.36);
  for (let i = 0; i <= n; i++) k.add(chip(0.09, h, 0.09, 0.025), color, { x: -len / 2 + (len * i) / n, y: h / 2 });
}
