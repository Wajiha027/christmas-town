// Where everything goes: streets, plaza, house plots, and the painted ground.
import * as THREE from 'three';
import { rng, PAINT, C } from './kit.js';

export const PLAZA = { x: 0, z: -12, r: 30 };
export const HIGH = 44; // z of the shopping street
export const SIZE = 240;

// dir 'x' runs west-east at z = at; dir 'z' runs north-south at x = at. Gentle wobble keeps the grid loose.
export const STREETS = [
  { dir: 'x', at: -66, amp: 2.4, ph: 0.4, w: 6, a: -62, b: 62 },
  { dir: 'x', at: -12, amp: 1.6, ph: 2.1, w: 6.4, a: -80, b: -24 },
  { dir: 'x', at: -12, amp: 1.6, ph: 2.1, w: 6.4, a: 24, b: 80 },
  { dir: 'x', at: HIGH, amp: 0, ph: 0, w: 8.4, a: -80, b: 80 },
  { dir: 'x', at: 75, amp: 1.6, ph: 1.2, w: 5.6, a: -60, b: 60 },
  { dir: 'z', at: 0, amp: 0, ph: 0, w: 7, a: 10, b: 75 },
  { dir: 'z', at: -80, amp: 1.5, ph: 1.4, w: 5.4, a: -40, b: 44 },
  { dir: 'z', at: 80, amp: 1.5, ph: 0.2, w: 5.4, a: -40, b: 44 },
  { dir: 'z', at: -46, amp: 2, ph: 0.9, w: 6, a: -66, b: 75 },
  { dir: 'z', at: 46, amp: 2, ph: 2.6, w: 6, a: -66, b: 75 },
];
export const centre = (s, t) => s.at + s.amp * Math.sin(t * 0.05 + s.ph);
const pt = (s, t, off = 0) => (s.dir === 'x' ? [t, centre(s, t) + off] : [centre(s, t) + off, t]);

// How far from the middle of a street its pavement runs.
export const walkOff = (s) => (s.at === HIGH && s.dir === 'x' ? 2.85 : s.w === 7 ? 3.05 : s.w / 2 - 0.05);

export function streetDistance(x, z) {
  let m = 1e9;
  for (const s of STREETS) {
    const t = s.dir === 'x' ? x : z, o = s.dir === 'x' ? z : x, c = Math.max(s.a, Math.min(s.b, t));
    m = Math.min(m, Math.hypot(t - c, o - centre(s, c)) - s.w / 2);
  }
  return m;
}
export const plazaDistance = (x, z) => Math.hypot(x - PLAZA.x, z - PLAZA.z) - PLAZA.r;

export const RESERVED = [[0, -54, 12], [-31, -41, 12.5], [32, -41, 13], [-36, 87, 9], [37, -25, 6.5], [14, -52, 4.5]]; // the last two: Santa takes off and comes in over them
// The cable car: valley station and mountain hut, and how far a spot is from the line between them.
export const LOW = { x: -44, z: -82 }, TOP = { x: -46, z: -190 };
export const cableDistance = (x, z) => { const a = TOP.x - LOW.x, b = TOP.z - LOW.z, u = Math.max(0, Math.min(1, ((x - LOW.x) * a + (z - LOW.z) * b) / (a * a + b * b))); return Math.hypot(LOW.x + a * u - x, LOW.z + b * u - z); };
export const inShops = (x, z) => Math.abs(x) < 38 && z > 23.5 && z < 62;

export function housePlots(target = 65) {
  const r = rng(77), out = [];
  const tryPlot = (s, t, side, back = 0) => {
    const [x, z] = pt(s, t, side * (s.w / 2 + 7.1 + back));
    if (z > 80 || (x / 91) ** 2 + (z / 89) ** 2 > 1) return;
    if (plazaDistance(x, z) < 7.5 || inShops(x, z)) return;
    if (RESERVED.some(([a, b, c]) => Math.hypot(a - x, b - z) < c + 3.6)) return;
    if (streetDistance(x, z) < 5.4) return;
    if (out.some((o) => Math.hypot(o.x - x, o.z - z) < 10.6)) return;
    const slope = s.amp * 0.05 * Math.cos(t * 0.05 + s.ph);
    const ry = s.dir === 'x' ? (side < 0 ? 0 : Math.PI) - slope : side < 0 ? Math.PI / 2 + slope : -Math.PI / 2 + slope;
    const [sx, sz] = pt(s, t, (side * s.w) / 2);
    out.push({ x, z, ry: ry + (r() - 0.5) * 0.1, street: [sx, sz] });
  };
  const run = (dir, side, step, shift) => STREETS.filter((s) => s.dir === dir).forEach((s) => { for (let t = s.a + 4 + shift; t <= s.b + 4; t += step) tryPlot(s, t, side); });
  run('x', -1, 11.6, 0); run('z', -1, 11.6, 0); run('z', 1, 11.6, 0); run('x', 1, 11.6, 0);
  for (const sh of [2, 4, 6, 8, 10]) for (const d of ['x', 'z']) for (const sd of [-1, 1]) run(d, sd, 11.6, sh);
  // infill: spare gaps beside a street
  for (let i = 0; i < 20000 && out.length < target; i++) {
    const s = STREETS[(r() * STREETS.length) | 0];
    tryPlot(s, s.a + r() * (s.b - s.a), r() < 0.5 ? -1 : 1, r() * 3.5);
  }
  const extra = Math.max(0, out.length - target), plots = out.filter((_, i) => Math.floor((i * extra) / out.length) === Math.floor(((i + 1) * extra) / out.length));
  // types and colours: avoid matching near neighbours
  plots.forEach((p, i) => {
    const near = plots.slice(0, i).filter((o) => Math.hypot(o.x - p.x, o.z - p.z) < 24);
    const pick = (n, key) => { let best = 0, bs = 1e9; for (let c = 0; c < n; c++) { const sc = near.filter((o) => o[key] === c).length + r() * 0.7 + (key === 'type' && c === 5 && plots.some((o) => o !== p && Math.hypot(o.x - p.x, o.z - p.z) < 12) ? 9 : 0); // the deep chalet needs room
      if (sc < bs) { bs = sc; best = c; } } return best; };
    p.type = pick(6, 'type'); p.col = pick(6, 'col');
    p.tint = PAINT[p.col];
    p.accent = [C.pineDark, '#f4f7fb', C.berry, '#23395c'][[1, 3, 3, 2, 1, 0][p.col] ];
    if (p.type === 2 || p.type === 5) p.accent = PAINT[p.col];
  });
  plots.forEach((p) => { p.back = p.type > 1 && p.type < 5 && plots.every((o) => o === p || Math.hypot(o.x - p.x + Math.sin(p.ry) * 0.5, o.z - p.z + Math.cos(p.ry) * 0.5) > 11.3); if (p.back) { p.x -= Math.sin(p.ry) * 0.5; p.z -= Math.cos(p.ry) * 0.5; } }); // houses with a porch stand a little further back
  return plots;
}

// ---- Ground painting: snow, cobbled streets, plaza rings, footpaths ---------
export function groundTexture(plots) {
  const N = 4096, cv = document.createElement('canvas'); cv.width = cv.height = N;
  const g = cv.getContext('2d'), r = rng(5), k = N / SIZE;
  g.fillStyle = C.snow; g.fillRect(0, 0, N, N);
  g.setTransform(k, 0, 0, k, N / 2, N / 2);
  g.lineCap = 'round'; g.lineJoin = 'round';
  for (let i = 0; i < 900; i++) { // very faint cool drifts
    const a = r() * 6.28, d = Math.sqrt(r()) * 100; g.fillStyle = r() < 0.5 ? 'rgba(205,220,240,.14)' : 'rgba(255,255,255,.3)';
    g.beginPath(); g.ellipse(Math.cos(a) * d, Math.sin(a) * d, 2 + r() * 5, 1 + r() * 2.5, r() * 3, 0, 7); g.fill();
  }
  const path = (s, off = 0) => { g.beginPath(); for (let t = s.a; t <= s.b; t += 1.5) { const [x, z] = pt(s, t, off); t === s.a ? g.moveTo(x, z) : g.lineTo(x, z); } };
  // footpaths
  for (const p of plots) {
    const fx = p.x + Math.sin(p.ry) * 4.8, fz = p.z + Math.cos(p.ry) * 4.8;
    g.strokeStyle = 'rgba(176,192,214,.55)'; g.lineWidth = 1.7; g.beginPath(); g.moveTo(fx, fz); g.lineTo(...p.street); g.stroke();
    for (let i = 0; i <= 5; i++) { g.fillStyle = '#93a2b8'; g.beginPath(); g.ellipse(fx + (p.street[0] - fx) * i / 5 + (r() - .5) * .2, fz + (p.street[1] - fz) * i / 5, .5, .36, r() * 3, 0, 7); g.fill(); }
  }
  for (const s of STREETS) { path(s); g.strokeStyle = 'rgba(190,205,226,.7)'; g.lineWidth = s.w + 1.6; g.stroke(); }
  for (const s of STREETS) { path(s); g.strokeStyle = '#8493aa'; g.lineWidth = s.w; g.stroke(); }
  const shades = ['#a2b0c4', '#94a3b9', '#adbacd', '#8b9ab1', '#b6c2d3'];
  const stone = (x, z, w, h, a, c) => { g.save(); g.translate(x, z); g.rotate(a); g.fillStyle = c; g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, 0.12); g.fill(); g.restore(); };
  for (const s of STREETS) {
    let row = 0;
    for (let t = s.a - 1; t < s.b + 1; t += 0.5, row++) for (let o = -s.w / 2 + 0.25; o < s.w / 2; o += 0.68) {
      const edge = Math.abs(o) / (s.w / 2);
      if (r() < (edge - 0.78) * 3) continue;
      const [x, z] = pt(s, t, o + (row % 2) * 0.34);
      stone(x, z, s.dir === 'x' ? 0.44 : 0.62, s.dir === 'x' ? 0.62 : 0.44, 0, shades[(r() * 5) | 0]);
    }
  }
  for (const s of STREETS) { // packed snow between the wheel tracks and along the kerbs
    for (const off of [0, -s.w * 0.36, s.w * 0.36]) for (let t = s.a; t < s.b; t += 0.7) {
      const [x, z] = pt(s, t, off + (r() - 0.5) * 0.9);
      g.fillStyle = `rgba(236,243,252,${0.12 + r() * 0.3})`; g.beginPath(); g.ellipse(x, z, s.dir === 'x' ? 1.4 : 0.5, s.dir === 'x' ? 0.5 : 1.4, 0, 0, 7); g.fill();
    }
  }
  // pavements: pale slabs behind a kerb, on both sides of every street
  const crossing = (s, x, z, q) => STREETS.some((o) => { if (o === s) return false; const t = o.dir === 'x' ? x : z, u = o.dir === 'x' ? z : x; return t > o.a && t < o.b && Math.abs(u - centre(o, t)) < o.w / 2 + q; });
  for (const s of STREETS) {
    const hi = s.at === HIGH && s.dir === 'x', lo = walkOff(s) - 0.66, top = walkOff(s) + (hi ? 1.3 : 0.66);
    for (const sd of [-1, 1]) for (let t = s.a; t < s.b; t += 0.62) {
      const [x, z] = pt(s, t, (sd * (lo + top)) / 2); if (crossing(s, x, z, -0.7)) continue;
      const slab = (o, wide, c) => { const [X, Z] = pt(s, t, sd * o); stone(X, Z, s.dir === 'x' ? 0.57 : wide, s.dir === 'x' ? wide : 0.57, 0, c); };
      const n = hi ? 3 : 2, w = (top - lo) / n; for (let i = 0; i < n; i++) slab(lo + (i + 0.5) * w, w - 0.05, ['#cfd9e7', '#c4d0e1', '#d9e2ee'][(r() * 3) | 0]);
      slab(lo - 0.07, 0.13, '#6f7f98');
    }
  }
  // plaza
  const { x: px, z: pz, r: R } = PLAZA;
  g.fillStyle = '#8493aa'; g.beginPath(); g.arc(px, pz, R, 0, 7); g.fill();
  for (let q = 1, i = 0; q < R; q += 0.72, i++) {
    const n = Math.floor((q * 6.283) / 0.95), band = i % 9 === 8;
    for (let j = 0; j < n; j++) {
      const a = ((j + (i % 2) * 0.5) / n) * 6.283;
      if (r() < (q / R - 0.93) * 6) continue;
      stone(px + Math.cos(a) * q, pz + Math.sin(a) * q, 0.62, 0.86, a, band ? '#6b7c98' : shades[(r() * 5) | 0]);
    }
  }
  for (let i = 0; i < 420; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * R; g.fillStyle = `rgba(238,244,252,${0.08 + r() * 0.2})`; g.beginPath(); g.ellipse(px + Math.cos(a) * d, pz + Math.sin(a) * d, 0.8 + r() * 1.8, 0.4 + r(), r() * 3, 0, 7); g.fill(); }
  // footprints wandering across gardens
  for (let i = 0; i < 34; i++) {
    let x = (r() - 0.5) * 150, z = (r() - 0.5) * 150, a = r() * 6.28;
    for (let j = 0; j < 40; j++) {
      a += (r() - 0.5) * 0.35; x += Math.cos(a) * 0.7; z += Math.sin(a) * 0.7;
      if (streetDistance(x, z) < 0.4 || plazaDistance(x, z) < 0.5) continue;
      const s = j % 2 ? 0.17 : -0.17; g.fillStyle = 'rgba(150,170,200,.55)';
      g.beginPath(); g.ellipse(x - Math.sin(a) * s, z + Math.cos(a) * s, 0.2, 0.1, a, 0, 7); g.fill();
    }
  }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
