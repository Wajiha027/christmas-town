// The square: Christmas tree, market stalls, carousel, ice rink, chapel, inn, Santa's workshop, plus the station.
import * as THREE from 'three';
import { Kit, C, BULBS, DROP, lod, chip, softBox, cyl, orb, ball, ring, lathe, loft, tube, archGeo, deform, wob, snowPillow, gableRoof, planks, gablePlanks, stoneBase, cornerBoards, storey, gable, floor, panelTime, turned, present, TH, windowUnit, doorUnit, chimney, lantern, wreath } from './kit.js';
import { onWall, wins, atticRound } from './houses.js';
import { sign, awning } from './shops.js';
import { pineTier } from './nature.js';
import { PLAZA } from './layout.js';
import { STATION } from './railway.js';

const TAU = Math.PI * 2;
export const polar = (a, r) => ({ x: PLAZA.x + Math.cos(a) * r, z: PLAZA.z + Math.sin(a) * r });
const facing = (p) => Math.atan2(PLAZA.x - p.x, PLAZA.z - p.z);
export const RINK = { x: 15.5, z: -0.5, a: 9.5, b: 6.6 };
export const CAROUSEL = { x: -16, z: 0.5 };

// ---- 18 m tree ---------------------------------------------------------------
const tierTimes = [];
export function christmasTree(_, t0 = 0) {
  const k = new Kit(70).begin({ t0, H: 24, wood: false }), n = 11, y0 = 2.1, yTop = 16.4;
  k.add(cyl(0.6, 0.85, 3, 10), C.logDark, { y: 1.4 });
  k.add(lathe([[0, 0], [4.6, 0], [4.75, 0.25], [4.7, 0.95], [4.45, 1.05], [4.3, 0.85], [0, 0.85]], 32), C.stone);
  for (let i = 0; i < 26; i++) k.at({ ry: (i / 26) * TAU }, () => k.add(chip(1.02, 0.8, 0.3, 0.1), i % 3 ? C.stone : '#a3aec0', { y: 0.45, z: 4.62, jit: 0.2 }));
  k.add(deform(cyl(4.4, 4.5, 0.5, 32), (v) => { if (v.y > 0) v.y += wob(v.x, v.z, 2) * 0.12; }), C.snow, { y: 1 });
  const col = [C.berry, '#2f7d57', '#3f8fd0', '#f4f7fd', C.gold, C.teal];
  k.next(0.2);
  for (let i = 0; i < 24; i++) { const a = i * (TAU / 24) + k.r() * 0.05, d = 5.55 + (i % 2) * 0.95; if (i % 3 === 0) k.next(0.08); present(k, Math.cos(a) * d, Math.sin(a) * d, 0.5 + k.r() * 0.4, col[i % 6], col[(i + 3) % 6], 0.02); }
  for (let i = 0; i < n; i++) {
    tierTimes[i] = k.next(0.24);
    const t = i / n, y = y0 + (yTop - y0) * t, h = i === n - 1 ? 0.6 : ((yTop - y0) / n) * (i ? 1.6 : 1.45) * (1 - 0.3 * t), r = rad(t);
    k.at({ y, ry: i * 0.7 }, () => pineTier(k, { r, h, seg: Math.max(12, Math.round(34 * (1 - t * 0.62))), snow: 0.9, green: i % 2 ? '#1c5a40' : '#23694a', droop: 0.5, jag: 0.24 }));
    const m = Math.round(r * 4.4);
    for (let j = 0; j < m; j++) {
      const a = (j / m) * TAU + i * 1.3, br = 0.17 + k.r() * 0.13, q = 0.95 + k.r() * 0.05;
      k.add(ball(br, 1), ['#d2273c', C.gold, '#e9eef8', '#3f8fd0', '#d2273c'][(i * 2 + j) % 5], { x: Math.cos(a) * r * q, y: y - 0.28 + k.r() * 0.2, z: Math.sin(a) * r * q, glow: 0.12 });
    }
  }
  k.next(0.45); return treeTop(k);
}
const rad = (t) => 5.6 * Math.pow(1 - t, 0.86) + 0.55;
// light garland winding from top to bottom (kept apart so it can twinkle)
export function treeLights(t0 = 0) {
  const k = new Kit(71).begin({ t0, H: 24, wood: false }), n = 11, y0 = 2.1, yTop = 16.4;
  const turns = 11, N = 560;
  for (let i = 0; i < N; i++) {
    const t = i / N, y = y0 + 0.35 + (yTop - y0) * t, f = ((t * n) % 1), r = rad(t) * (1.03 - f * 0.34), a = Math.sqrt(1 - t) * -turns * TAU;
    k.now = tierTimes[Math.min(n - 1, Math.floor(t * n))];
    k.add(ball(0.09, 0), BULBS[(i + (i / 4 | 0)) % 4], { x: Math.cos(a) * r, y, z: Math.sin(a) * r, rx: i * 0.67, ry: i * 1.31, glow: 1.6, tw: 0.05 + k.r() * 0.9 });
  }
  return k;
}
function treeTop(k) {
  // star, top point at 18 m
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 0.44 : 0.95; i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
  s.closePath();
  const star = new THREE.ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.16, bevelSegments: 2 }); star.translate(0, 0, -0.08);
  k.add(star, '#ffd35e', { y: 17, ry: 0.3, glow: 2.4 });
  k.add(cyl(0.05, 0.12, 0.9, 6), C.gold, { y: 16.16 });
  return k;
}
// ---- Market stalls -------------------------------------------------------------
function stall(k, i) {
  const cols = [C.berry, '#2f7d57', C.mustard, C.teal], c = cols[i % 4], g = ['#d43f4d', '#f0b93b', '#fdfdff', '#57a4dc', '#53a868', '#b56a3a'], done = { finished: true };
  k.add(chip(3.44, 2.2, 0.12, 0.04), '#8f5d3c', { y: 1.13, z: -0.95 }); k.add(chip(3.3, 0.1, 0.45, 0.03), '#a8754b', { y: 1.7, z: -0.68 });
  for (let j = 0; j < 11; j++) k.add(ball(0.13, 0), g[(j + i) % 6], { x: -1.5 + j * 0.3, y: 1.88, z: -0.65, ...done });
  for (const s of [-1, 1]) { k.next(); k.add(chip(0.14, 0.95, 1.7, 0.05), C.wood, { x: s * 1.79, y: 0.5 }); for (const z of [-0.95, 0.95]) k.add(cyl(0.08, 0.09, 2.66, 7), C.trim, { x: s * 1.82, y: 1.35, z }); }
  k.next(); k.add(chip(3.4, 0.95, 0.24, 0.06), C.wood, { y: 0.5, z: 0.92 }); for (let j = 0; j < 6; j++) k.add(chip(0.5, 0.8, 0.08, 0.03), j % 2 ? '#8f5d3c' : '#7a4c30', { x: -1.45 + j * 0.58, y: 0.5, z: 1.05 });
  k.add(chip(3.4, 0.14, 0.95, 0.05), '#a8754b', { y: 1.02, z: 0.82 });
  for (let j = 0; j < 11; j++) {
    const x = -1.5 + j * 0.3, t = (j + i) % 4, q = g[(j * 2 + i) % 6];
    if (t === 0) k.add(ball(0.17, 1), q, { x, y: 1.24, z: 0.85, ...done }); else if (t === 1) k.add(softBox(0.26, 0.34, 0.26, 0.06, { k: 1 }), q, { x, y: 1.26, z: 0.8, ...done });
    else if (t === 2) k.add(cyl(0.02, 0.16, 0.42, 7), '#2b7a50', { x, y: 1.3, z: 0.8, ...done }); else k.add(cyl(0.12, 0.09, 0.26, 8), q, { x, y: 1.22, z: 0.9, ...done });
  }
  k.next(0.2); const w = 4.1, n = 10; // pitched striped canvas
  for (const s of [-1, 1]) k.at({ y: 3.75, ry: s > 0 ? 0 : Math.PI }, () => awning(k, w, 1.05, 1.5, c, n));
  k.add(softBox(w + 0.27, 0.36, 1.1, 0.17, { nx: 4 }), C.snow, { y: 3.72 }); k.add(ball(0.17, 1), '#ffd58c', { y: 2.2, z: 0.3, glow: 2 });
  for (let j = 0; j < 9; j++) k.bulb(-1.95 + j * 0.49, 2.55, 1.62, j, 0.1);
  k.paint(() => {
    k.next(0.1); k.add(cyl(0.42, 0.34, 0.75, 10), C.wood, { x: 2.75, y: 0.385, z: 0.7, ...done }); for (const y of [0.2, 0.55]) k.add(ring(0.4, 0.035, 4, 12), C.iron, { x: 2.75, y, z: 0.7, rx: Math.PI / 2 });
    k.add(ball(0.36, 1), C.snow, { x: 2.75, y: 0.76, z: 0.7, sy: 0.35 });
    k.next(0.1); k.add(softBox(0.8, 0.6, 0.7, 0.08), '#a8754b', { x: -2.75, y: 0.305, z: 0.3, ry: 0.3, ...done }); k.add(softBox(0.78, 0.2, 0.68, 0.09), C.snow, { x: -2.75, y: 0.66, z: 0.3, ry: 0.3 });
  });
}
export const STALL_ANGLES = [205, 226, 247, 293, 314, 335, 62, 118, 77, 103].map((d) => (d * Math.PI) / 180);

// ---- Carousel ------------------------------------------------------------------
function horse(k, coat, saddle) {
  k.add(orb(0.5, 10, 7), coat, { sx: 0.55, sy: 0.62, sz: 1.15 });
  k.add(cyl(0.15, 0.26, 0.75, 8), coat, { y: 0.42, z: 0.52, rx: 0.5 });
  k.add(softBox(0.22, 0.26, 0.52, 0.1), coat, { y: 0.78, z: 0.78, rx: 0.4 });
  for (const s of [-1, 1]) { k.add(cyl(0.01, 0.05, 0.16, 4), coat, { x: s * 0.07, y: 0.98, z: 0.6 }); k.add(cyl(0.08, 0.055, 0.62, 6), coat, { x: s * 0.15, y: -0.45, z: 0.42, rx: -0.75 }); k.add(cyl(0.09, 0.055, 0.66, 6), coat, { x: s * 0.15, y: -0.45, z: -0.42, rx: 0.65 }); }
  for (let i = 0; i < 5; i++) k.add(ball(0.12, 0), saddle, { y: 0.95 - i * 0.16, z: 0.5 - i * 0.07, sx: 0.6 });
  k.add(tube([[0, 0.12, -0.52], [0, 0.1, -0.78], [0, -0.35, -0.86]], 0.08, 6, 5), saddle);
  k.add(softBox(0.6, 0.16, 0.5, 0.07), saddle, { y: 0.31 }); k.add(chip(0.62, 0.5, 0.3, 0.05), C.gold, { y: 0.02, sx: 0.97 });
}
export function carousel(t0 = 0) {
  const base = new Kit(80).begin({ t0, wood: false }), k = new Kit(81).begin({ t0, gap: 0.12 }), R = 5.3, done = { finished: true };
  k.next(0.3);
  base.add(lathe([[0, 0.5], [R + 0.35, 0.5], [R + 0.5, 0.4], [R + 0.5, 0.1], [R + 0.8, 0]], 36), C.berry);
  base.add(ring(R + 0.42, 0.1, 5, 48), C.gold, { y: 0.42, rx: Math.PI / 2 });
  for (let i = 0; i < 24; i++) base.at({ ry: (i / 24) * TAU }, () => base.add(chip(0.7, 0.2, 0.08, 0.03), i % 2 ? '#fff' : C.gold, { y: 0.24, z: R + 0.53 }));
  k.add(cyl(R + 0.1, R + 0.1, 0.12, 36), '#c18b5b', { y: 0.58 }); k.add(cyl(R - 1.1, R - 1.1, 0.06, 32), '#a8703f', { y: 0.64 });
  k.next(); k.add(cyl(1.15, 1.35, 3.9, 12), '#f7faff', { y: 2.575 });
  for (let i = 0; i < 12; i++) k.at({ ry: (i / 12) * TAU }, () => { k.add(archGeo(0.44, 1.9, 0.05, 0.02), i % 2 ? '#a8d2ee' : '#ffdf9b', { ...done, y: 1.4, z: 1.18, glow: 0.35 }); k.add(ball(0.09, 0), '#ffe0a0', { ...done, y: 3.6, z: 1.24, glow: 2.4 }); });
  const hs = ['#fbfdff', '#c98a55', '#6d4633', '#e3e8f2'], sd = [C.berry, C.teal, '#3f77c0', C.mustard, C.green];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU, r = i % 2 ? 3 : 4.35, y = 1.75 + Math.sin(i * 2.2) * 0.35;
    k.next(); k.at({ x: Math.cos(a) * r, z: Math.sin(a) * r, ry: -a }, () => { k.add(cyl(0.045, 0.045, 3.92, 6), C.gold, { y: 2.6 }); k.at({ y, s: 1.05 }, () => horse(k, hs[i % 4], sd[i % 5])); });
  }
  k.next(0.3);
  // canopy: striped cone, scalloped drum, snow cap
  const n = 24, col = [C.berry, '#fbfdff'];
  const cone = (r0, y0, r1, y1, i, c, o) => { const a = (i / n) * TAU, b = ((i + 1) / n) * TAU, p = [r0 * Math.cos(a), y0, r0 * Math.sin(a), r0 * Math.cos(b), y0, r0 * Math.sin(b), r1 * Math.cos(a), y1, r1 * Math.sin(a), r1 * Math.cos(b), y1, r1 * Math.sin(b)]; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex([0, 1, 2, 1, 3, 2]); g.computeVertexNormals(); k.add(g, c, o); };
  const prof = [[0.25, 7.4], [1.3, 6.35], [3.2, 5.45], [R + 0.5, 4.75]];
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < 3; j++) cone(...prof[j], ...prof[j + 1], i, col[i % 2], done);
    k.at({ ry: ((i + 0.5) / n) * -TAU + Math.PI / 2 }, () => { k.add(archGeo(1.44, 1, 0.06, 0.03), col[(i + 1) % 2], { ...done, y: 4.85, z: R + 0.42, rz: Math.PI }); k.add(ball(0.11, 0), '#ffd98d', { ...done, y: 4.72, z: R + 0.62, glow: 2.6, tw: 0.1 + i * 0.03 }); k.add(ball(0.09, 0), C.gold, { y: 3.88, z: R + 0.5 }); });
  }
  k.add(cyl(R + 0.28, R + 0.28, 0.16, 32), '#f7faff', { y: 4.66 });
  k.add(loft([0.2, 0.6, 1, 1.12, 1.05].map((q, i) => Array.from({ length: 30 }, (_, j) => { const a = (j / 30) * TAU, r = q * 2.3 * (1 + (i > 1 ? 0.16 * Math.sin(j * 1.9) : 0)); const y = [7.62, 7.05, 6.25, 5.98, 5.85][i]; return [Math.cos(a) * r, y + (i > 1 ? -(r - 2.3) * 0.46 : 0), Math.sin(a) * r]; })), true), C.snow);
  k.add(cyl(0.05, 0.05, 1.3, 6), C.gold, { y: 7.9 }); k.add(ball(0.24, 1), C.gold, { y: 8.55, glow: 0.7 });
  k.add(chip(0.9, 0.4, 0.05, 0.02), C.berry, { x: 0.48, y: 8.2 });
  k.paint(); base.H = k.H;
  const g = new THREE.Group(), spin = k.mesh(); g.add(base.mesh(), spin); g.position.set(CAROUSEL.x, 0.02, CAROUSEL.z); g.userData.spin = spin; g.userData.done = k.done;
  return g;
}

// ---- Ice rink ------------------------------------------------------------------
function rinkFence(k) {
  const { x, z, a, b } = RINK, e = (t, q = 0) => [x + Math.cos(t) * (a + q), z + Math.sin(t) * (b + q)];
  const n = 36;
  k.add(loft([[-0.75, 0.05], [-0.55, 0.42], [0, 0.52], [0.6, 0.38], [1.1, 0.02]].map(([q, y], i) => Array.from({ length: 72 }, (_, j) => { const t = (j / 72) * TAU, [px, pz] = e(t, q + (i > 2 ? wob(j * 0.6, i, 2) * 0.2 : 0)); return [px, y + (i === 2 ? wob(j * 0.5, 3, 1) * 0.08 : 0), pz]; }))), C.snow);
  for (let i = 0; i < n; i++) {
    if (i === 27 || i === 28) continue; // gate, on the side facing the tree
    const t0 = (i / n) * TAU, t1 = ((i + 1) / n) * TAU, p = e(t0), q = e(t1), len = Math.hypot(q[0] - p[0], q[1] - p[1]), ry = -Math.atan2(q[1] - p[1], q[0] - p[0]);
    k.next(0.045); k.add(cyl(0.09, 0.1, 1.0, 7), C.trim, { x: p[0], y: 0.95, z: p[1], ry: ry + 0.4 });
    k.add(ball(0.13, 1), i % 2 ? '#ffd98d' : '#ffe9bd', { finished: true, x: p[0], y: 1.5, z: p[1], glow: 1.8 });
    k.at({ x: (p[0] + q[0]) / 2, z: (p[1] + q[1]) / 2, ry }, () => { k.add(chip(len - 0.225, 0.14, 0.12, 0.04), C.berry, { y: 1.25 }); k.add(chip(len - 0.235, 0.08, 0.13, 0.035), C.snow, { y: 1.35 }); k.add(chip(len - 0.225, 0.1, 0.09, 0.03), C.trim, { y: 0.85 }); });
  }
  k.paint();
}
export function rink(k) {
  const { x, z, a, b } = RINK;
  const s = new THREE.Shape(); s.absellipse(0, 0, a - 0.55, b - 0.55, 0, TAU);
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 720; const g = cv.getContext('2d');
  const gr = g.createRadialGradient(512, 360, 40, 512, 360, 560); gr.addColorStop(0, '#a9d5ee'); gr.addColorStop(1, '#d3e9f7'); g.fillStyle = gr; g.fillRect(0, 0, 1024, 720);
  for (let i = 0; i < 260; i++) { g.strokeStyle = `rgba(255,255,255,${0.25 + k.r() * 0.45})`; g.lineWidth = 1 + k.r() * 1.6; g.beginPath(); g.ellipse(512 + (k.r() - 0.5) * 420, 360 + (k.r() - 0.5) * 260, 60 + k.r() * 260, 40 + k.r() * 160, k.r() * 3, k.r() * 6, k.r() * 6 + 1); g.stroke(); }
  const geo = new THREE.ShapeGeometry(s, 48), p = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / (2 * a) + 0.5, p.getY(i) / (2 * b) + 0.5);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: t, roughness: 0.22 })); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.1, z); m.receiveShadow = true;
  return m;
}

// ---- Buildings round the square ------------------------------------------------
function archWindow(k, w, h, c = C.trim) {
  k.add(archGeo(w + 0.3, h + 0.28, 0.12, 0.04), c, { y: -0.14 }); k.add(archGeo(w, h, 0.1, 0.01), C.glow, { z: 0.09, glow: 0.95 });
  k.add(chip(0.08, h, 0.08, 0.02), c, { y: h / 2, z: 0.22 }); for (const y of [0.3, 0.6]) k.add(chip(w, 0.08, 0.08, 0.02), c, { y: h * y, z: 0.22 });
  k.add(chip(w + 0.5, 0.16, 0.36, 0.05), c, { y: -0.12, z: 0.12 }); k.add(chip(w + 0.42, 0.14, 0.3, 0.06), C.snow, { y: 0, z: 0.16 });
}

function chapel(k) {
  k.H = 24; k.gap = 0.085;
  const w = 7.4, d = 11, B = 0.7, E = 6.1, rise = 4.2, wall = { color: '#dfe7f3', tint: 0, step: 0.5 }, tw = 3.8, tz = 8.42, tower = (fn) => k.at({ z: tz }, fn);
  stoneBase(k, w, d, B); tower(() => { stoneBase(k, tw, tw, B, 1.9, 0.157, 0.05); for (let i = 0; i < 4; i++) k.add(chip(2.7 + i * 0.4, 0.2, 0.46, 0.06), C.stone, { y: B - 0.09 - i * 0.175, z: tw / 2 + 0.44 + i * 0.4 }); });
  storey(k, w, d, B + 0.02, E - 0.06, { ...wall, at: { 0: [0], 1: [-3.6, -1.2, 1.2, 3.6], 2: [-1.8, 1.8], 3: [-3.6, -1.2, 1.2, 3.6] } });
  for (const s of [1, 3]) for (const u of [-3.6, -1.2, 1.2, 3.6]) onWall(k, s, w / 2, u, 2, () => archWindow(k, 1.05, 2.6));
  k.next();
  for (const s of [1, 3]) for (const u of [-2.4, 0, 2.4]) k.at({ ry: (s * Math.PI) / 2 }, () => k.at({ x: u, z: w / 2 }, () => { k.add(chip(0.5, 3.3, 0.6, 0.1), C.stone, { y: 1.97, z: 0.52 }); k.add(softBox(0.55, 0.3, 0.65, 0.14), C.snow, { y: 3.68, z: 0.52 }); }));
  k.next(); k.at({ z: d / 2 + 0.5 }, () => planks(k, 3, 0.94, B, 6.4, wall.color, 0, 0.5)); // passage between nave and tower
  gable(k, w, d, E - 0.04, rise + 0.02, wall);
  k.next(0.3); gableRoof(k, w, d, E, rise, { over: 0.6, lo: 0.3, seed: 41, color: '#3e5577', t: 0.6, lights: false });
  for (const s of [-1, 1]) for (let i = 0; i < 17; i++) k.bulb(s * 4.46, E + 0.1 - (rise / 3.7) * 0.6 - 0.2, -5 + i * 0.62, i);
  tower(() => {
    storey(k, tw, tw, B + 0.02, 4.6, wall);
    onWall(k, 0, tw / 2, 0, B + 0.1, () => { // arched double door
      k.add(archGeo(2.1, 3.3, 0.16, 0.05), C.trim); k.add(archGeo(1.7, 3.05, 0.1, 0.02), C.berry, { z: 0.14 });
      k.add(chip(0.08, 3, 0.06, 0.02), '#5e1020', { y: 1.5, z: 0.28 }); for (const x of [-0.42, 0.42]) k.at({ x, y: 1.75, z: 0.3 }, () => wreath(k, 0.28));
      for (const x of [-1.45, 1.45]) k.at({ x, y: 2.1, z: 0.3 }, () => lantern(k, 1));
    });
    storey(k, tw, tw, 4.6, 8.42, wall);
    onWall(k, 0, tw / 2, 0, 6.35, () => { // rose window
      k.add(cyl(0.95, 0.95, 0.12, 20), C.glow, { rx: Math.PI / 2, glow: 1 }); k.add(ring(0.98, 0.15, 6, 20), C.trim, { z: 0.06 });
      for (let i = 0; i < 6; i++) k.add(chip(1.9, 0.08, 0.1, 0.02), C.trim, { z: 0.08 + i * 0.012, rz: (i * Math.PI) / 6 }); k.add(cyl(0.24, 0.24, 0.12, 10), C.berry, { rx: Math.PI / 2, z: 0.21 });
    });
    for (const s of [1, 3]) onWall(k, s, tw / 2, 0, 5.3, () => archWindow(k, 0.8, 2));
    k.next(); k.add(chip(tw + 0.5, 0.33, tw + 0.5, 0.1), C.trim, { y: 8.6 }); k.add(softBox(tw + 0.43, 0.2, tw + 0.43, 0.09), C.snow, { y: 8.82 });
    k.next(); k.add(ball(0.18, 1), C.gold, { y: 9.42 }); k.add(lathe([[0.95, 9.45], [0.8, 9.6], [0.55, 10], [0.42, 10.5], [0, 10.75]], 14), C.gold);
    for (const x of [-1, 1]) for (const z of [-1, 1]) { k.next(); k.add(chip(0.32, 2.36, 0.32, 0.06), '#f7faff', { x: (x * tw) / 2, y: 10.12, z: (z * tw) / 2 }); }
    for (let i = 0; i < 4; i++) { k.next(); k.at({ ry: (i * Math.PI) / 2 }, () => { for (const x of [-0.85, 0, 0.85]) k.add(chip(0.12, 2.34, 0.12, 0.03), C.trim, { x, y: 10.12, z: tw / 2 - 0.1 }); k.add(chip(tw - 0.4, 0.18, 0.2, 0.04), C.trim, { y: 9.4, z: tw / 2 - 0.05 }); }); }
    k.next(); k.add(chip(tw + 0.5, 0.36, tw + 0.5, 0.1), C.trim, { y: 11.5 });
    k.next(0.3);
    k.add(loft([[0.05, 18.2], [1.03, 15.23], [2.36, 12.39], [2.95, 11.7]].map(([r, y]) => Array.from({ length: 8 }, (_, j) => { const a = (j / 8) * TAU + Math.PI / 8; return [Math.cos(a) * r, y, Math.sin(a) * r]; }))), '#3e5577');
    k.add(loft([[0.08, 18.4], [0.75, 16.2], [1.42, 14.2], [1.62, 13.5], [1.3, 13.45]].map(([r, y], i) => Array.from({ length: 24 }, (_, j) => { const a = (j / 24) * TAU, q = i > 2 ? 1 + 0.12 * Math.sin(j * 2.1) : 1; return [Math.cos(a) * r * q, y - (i > 2 ? (q - 1) * 4 : 0), Math.sin(a) * r * q]; }))), C.snow);
    k.add(loft([[2.2, 12.8], [3, 12], [3.15, 11.75], [2.8, 11.7]].map(([r, y], i) => Array.from({ length: 24 }, (_, j) => { const a = (j / 24) * TAU, q = i < 1 ? 1 + 0.05 * Math.sin(j * 1.7) : 1; return [Math.cos(a) * r * q, y, Math.sin(a) * r * q]; }))), C.snow);
    k.next(); k.add(chip(0.14, 1.5, 0.14, 0.04), C.gold, { y: 19.1 }); k.add(chip(0.8, 0.14, 0.15, 0.04), C.gold, { y: 19.3 });
  });
  k.paint();
}

function inn(k, smoke) {
  k.H = 21; k.gap = 0.075;
  const w = 13, d = 8, B = 0.7, g = 3.4, U = B + g, wall = '#eaf0f9', beam = '#5b3a2b', E = U + 5.4, W = w + 0.6, D = d + 0.6;
  stoneBase(k, w, d, B); k.add(chip(w - 0.06, 0.2, d - 0.06, 0.04), C.wood, { y: B + 0.06 });
  const rubble = (k, len, y0, y1) => { if (!lod.low) for (let r = 0; r < 6; r++) for (let x = -len / 2 + 0.03 + (r % 2) * 0.3; x < len / 2 - 0.8; x += 0.95) if (k.r() < 0.76) k.add(chip(0.8, 0.46, 0.16, 0.07, true), k.r() < 0.4 ? '#8794a9' : '#b2bccc', { x: x + 0.42, y: y0 + 0.27 + r * 0.52, z: 0.03, jit: 0.16 }); };
  storey(k, w, d, B + 0.17, U - 0.16, { color: '#a3aec0', tint: 0, step: 1.5, post: '#8794a9', face: rubble, at: { 0: [-4.95, -2.75, 0, 2.75, 4.95], 1: [-2, 2], 2: [-3.3, 0, 3.3], 3: [-2, 2] } });
  wins(k, 0, d / 2 + 0.08, [-4.95, -2.75, 2.75, 4.95], B + 1.75, { w: 1.1, h: 1.6, shutters: false });
  onWall(k, 0, d / 2 + 0.06, 0, B + 0.05, () => { k.add(archGeo(1.9, 2.75, 0.18, 0.06), beam); k.add(archGeo(1.5, 2.5, 0.1, 0.02), '#2f7d57', { z: 0.16 }); k.at({ y: 1.6, z: 0.32 }, () => wreath(k, 0.36)); for (const x of [-0.95, 0.95]) k.at({ x: x * 1.18, y: 1.9, z: 0.3 }, () => lantern(k, 0.9)); });
  k.as(0, () => k.at({ y: B, z: d / 2 }, () => { for (let i = 0; i < 3; i++) k.add(chip(2.5 + i * 0.4, 0.24, 0.46, 0.06), C.stone, { y: -0.12 - i * 0.22, z: 0.4 + i * 0.42 }); }));
  const band = (y, h, wide = true) => { floor(k, W, D, y, h, 0.09, beam); if (wide) for (const x of [-3.7, 3.7]) k.add(chip(3.76, h - 0.02, 0.6, 0.06), beam, { x, y, z: D / 2 + 0.4 }); };
  const timber = (k, len, y0, y1) => { for (const e of [-1, 1]) k.add(chip(0.2, y1 - y0 - 0.02, 0.13, 0.04), beam, { x: e * (len / 2 - 0.11), y: (y0 + y1) / 2, z: 0.02 }); };
  const op = { shutterColor: '#2f7d57', shutterTint: 0 };
  for (const [y0, y1, wy] of [[U + 0.15, U + 2.55, U + 1.45], [U + 2.85, E - 0.31, U + 3.94]]) {
    band(y0 - 0.15, 0.28);
    storey(k, W, D, y0, y1, { color: wall, tint: 0, step: 1.2, post: beam, face: timber, at: { 0: [-4.6, 0, 4.6], 1: [-1.9, 1.9], 2: [-4.6, -1.55, 1.55, 4.6], 3: [-1.9, 1.9] } });
    wins(k, 2, D / 2, [-4.6, -1.55, 1.55, 4.6], wy, op); for (const s of [1, 3]) wins(k, s, W / 2, [-1.9, 1.9], wy, op);
    if (y0 > 6) wins(k, 0, D / 2, [0], wy, { ...op, h: 1.1 });
    else { k.next(); k.at({ y: U + 1.25, z: D / 2 + 0.24, rx: -0.06 }, () => sign(k, 'The Oversleep Inn', 3.0, 0.7, '#1f5a43')); }
    for (const x of [-3.7, 3.7]) { // bays under the twin gables
      k.next(); k.at({ x, z: D / 2 + 0.37 }, () => { planks(k, 3.7, 0.5, y0, y1, wall, 0, 1.2); k.at({ z: 0.25 }, () => { timber(k, 3.7, y0, y1); k.at({ y: wy }, () => windowUnit(k, 1.5, 1.2, op)); }); });
    }
  }
  band(E - 0.17, 0.25, false);
  k.at({ ry: Math.PI / 2 }, () => gable(k, D, W, E - 0.03, 3.62, { color: wall, tint: 0, step: 0.6, sides: [1, 3] }));
  let surf; k.next(0.3);
  k.at({ ry: Math.PI / 2 }, () => { surf = turned(gableRoof(k, D, W, E, 3.6, { eaves: (x) => Math.abs(Math.abs(x) - 3.7) > 2.7, seed: 51, t: 0.75, over: 0.15, icicles: false, color: '#54352c' })); });
  for (const x of [-3.7, 3.7]) k.at({ x, z: D / 2 + 0.52 }, () => { // the twin gables belong to the roof
    planks(k, 3.7, TH, E - 0.29, E - 0.04, wall, 0, 1); gablePlanks(k, 3.7, TH, E - 0.03, 2.3, wall, 0, 0.6, 0);
    for (const e of [-1, 1]) k.add(chip(0.2, 1.7, 0.14, 0.04), beam, { x: e * 0.75, y: E + 0.95, z: 0.14, rz: e * 0.62 });
    k.at({ z: -1.9 }, () => gableRoof(k, 3.7, 4, E, 2.4, { seed: 53 + x, over: 0.5, lo: 0.4, t: 0.66, icicles: false, back: (q) => (1.2 + q * (2.4 / 1.85)) / (3.6 / (D / 2)) - (D / 2 + 0.52 - 1.9) - 0.08 }));
  });
  chimney(k, -4.8, -1.8, surf, E + 5.2, smoke, C.stone); chimney(k, 4.8, -1.8, surf, E + 5, smoke, C.stone);
  k.paint(() => [[-1.9, 6.3, 0.7, C.berry, C.gold], [-2.5, 6.9, 0.55, '#3f8fd0', '#fff'], [2, 6.4, 0.65, '#2f7d57', '#fff']].forEach((a) => { k.next(0.1); present(k, ...a, 0.05); }));
}

function workshop(k, smoke) {
  k.H = 18; k.gap = 0.08;
  const w = 12, d = 8.4, B = 0.6, M = B + 3.1, E = B + 5.8, red = '#b3202f', grn = '#2f7d57', wall = { color: red, tint: 0 }, zf = d / 2 + 0.41;
  stoneBase(k, w, d, B); k.add(chip(w - 0.06, 0.2, d - 0.06, 0.04), C.wood, { y: B + 0.06 }); k.add(chip(3.2, 0.5, 2.3, 0.08), C.stone, { y: 0.3, z: d / 2 + 1.05 }); k.add(chip(5.1, 0.55, 0.8, 0.08), C.stone, { y: 0.33, z: zf });
  const at = { 0: [-4.3, 0, 4.3], 1: [-2.2, 2.2], 2: [-4, 0, 4], 3: [-2.2, 2.2] }, op = { shutterColor: grn, shutterTint: 0 };
  storey(k, w, d, B + 0.17, M - 0.13, { ...wall, at });
  wins(k, 0, d / 2, [-4.3, 4.3], B + 1.6, { ...op, w: 1.2, box: true }); wins(k, 2, d / 2, [-4, 0, 4], B + 1.6, op); for (const s of [1, 3]) wins(k, s, w / 2, [-2.2, 2.2], B + 1.6, op);
  k.next(); k.at({ z: zf }, () => { // workshop front: doors, then the sign above
    planks(k, 5.2, 0.8, B + 0.05, M - 0.13, grn);
    for (const s of [-1, 1]) k.add(chip(0.3, M - B - 0.2, 0.82, 0.06), C.trim, { x: s * 2.6, y: (M + B) / 2 - 0.04, z: 0.04 });
    k.at({ y: B + 0.04, z: 0.4 }, () => {
      for (const s of [-1, 1]) { k.add(chip(1.35, 2.6, 0.14, 0.04), '#f7faff', { x: s * 0.7, y: 1.32, z: 0.03 }); k.add(chip(1.05, 2.3, 0.08, 0.03), red, { x: s * 0.7, y: 1.32, z: 0.1 }); k.add(chip(0.14, 2.4, 0.08, 0.03), '#f7faff', { x: s * 0.7, y: 1.32, z: 0.14, rz: s * 0.4 }); k.at({ x: s * 0.7, y: 1.8, z: 0.24 }, () => wreath(k, 0.33)); }
      k.add(chip(3.2, 0.24, 0.32, 0.07), C.trim, { y: 2.74, z: 0.1 });
    });
  });
  floor(k, w, d, M); k.add(chip(5.4, 0.23, 0.86, 0.07), C.trim, { y: M, z: zf + 0.06 });
  storey(k, w, d, M + 0.13, E - 0.3, { ...wall, at });
  wins(k, 0, d / 2, [-4.3, 4.3], B + 4.35, { ...op, h: 1.1 }); wins(k, 2, d / 2, [-4, 0, 4], B + 4.35, { ...op, h: 1.1 }); for (const s of [1, 3]) wins(k, s, w / 2, [-2.2, 2.2], B + 4.35, op);
  k.next(); k.at({ z: zf }, () => { planks(k, 5.2, 0.8, M + 0.13, 5.42, grn); for (const s of [-1, 1]) k.add(chip(0.3, 1.58, 0.82, 0.06), C.trim, { x: s * 2.6, y: 4.62, z: 0.04 }); k.at({ y: M + 0.88, z: 0.52, rx: -0.06 }, () => sign(k, "Santa's Workshop", 4.5, 0.86, C.berry)); });
  floor(k, w, d, E - 0.17, 0.24, -0.02);
  k.at({ ry: Math.PI / 2 }, () => gable(k, d, w, E - 0.03, 3.52, { ...wall, sides: [1, 3] }));
  for (const s of [1, 3]) onWall(k, s, w / 2, 0, E + 1.4, () => atticRound(k, 0.05, 0));
  k.next(0.3); let surf;
  k.at({ ry: Math.PI / 2 }, () => { surf = turned(gableRoof(k, d, w, E, 3.5, { eaves: (x) => Math.abs(x) > 3.6, seed: 61, t: 0.78, over: 0.45, icicles: false, color: '#27543f', trim: '#f7faff' })); });
  k.at({ z: zf }, () => { // the clock gable comes down with the roof
    planks(k, 5.2, 0.8, 5.44, E + 1, grn); for (const s of [-1, 1]) k.add(chip(0.3, 1.9, 0.82, 0.06), C.trim, { x: s * 2.6, y: 6.41, z: 0.04 });
    gablePlanks(k, 5.2, 0.8, E + 1, lod.low ? 2.45 : 2.62, grn); k.at({ z: -1.5 }, () => gableRoof(k, 5.2, 3.8, E + 1, 2.8, { seed: 63, over: 0.6, lo: 0.5, t: 0.7, color: '#27543f', icicles: false, back: (q) => Math.max(0.05, (-0.3 + q * (2.8 / 2.6)) / (3.5 / (d / 2))) - (zf - 1.5) }));
    k.at({ y: E + 1.35, z: 0.44 }, () => { k.add(cyl(1, 1, 0.16, 24), '#fffaf0', { rx: Math.PI / 2, glow: 0.35, finished: true }); k.add(ring(1.02, 0.14, 6, 24), C.gold, { z: 0.06 }); for (let i = 0; i < 12; i++) k.at({ rz: (i * TAU) / 12 }, () => k.add(chip(0.07, 0.17, 0.05, 0.02), C.iron, { y: 0.76, z: 0.1 })); k.add(chip(0.1, 0.62, 0.05, 0.02), C.berry, { y: 0.24, z: 0.13 }); k.add(chip(0.1, 0.5, 0.05, 0.02), C.berry, { x: 0.2, z: 0.15, rz: 1.57 }); });
  });
  chimney(k, -4.4, -1.9, surf, E + 5, smoke); chimney(k, 3.9, -1.7, surf, E + 4.6, smoke);
  k.paint(() => {
    for (const s of [-1, 1]) { k.next(0.1); k.at({ y: 0.03 }, () => candy(k, s * 2.1, d / 2 + 1.9)); }
    const c = [C.berry, C.gold, '#3f8fd0', grn, '#fff', C.teal];
    for (let i = 0; i < 9; i++) { k.next(0.07); present(k, -8.6 + (i % 3) * 0.95 - 0.9, 1.6 + Math.floor(i / 3) * 1.0, 0.6 + (i % 4) * 0.08, c[i % 6], c[(i + 2) % 6], 0.02); }
  });
}
function candy(k, x, z, h = 2.1) {
  const c = new THREE.CatmullRomCurve3([[x, 0, z], [x, h * 0.75, z], [x + 0.12, h, z], [x + 0.42, h + 0.12, z], [x + 0.66, h - 0.1, z], [x + 0.68, h - 0.35, z]].map((p) => new THREE.Vector3(...p))), n = 14;
  for (let i = 0; i < n; i++) { const a = c.getPointAt(i / n), b = c.getPointAt((i + 0.5) / n), e = c.getPointAt((i + 1) / n); k.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([a, b, e]), 2, 0.12, 7), i % 2 ? '#fff' : '#d7283d', { finished: true }); }
}
export function sleigh(k) {
  for (const s of [-1, 1]) { k.add(tube([[s * 0.65, 0.1, -1.6], [s * 0.65, 0.1, 1.3], [s * 0.65, 0.45, 1.9], [s * 0.65, 0.95, 1.75]], 0.06, 14, 5), C.gold); for (const z of [-0.9, 0.7]) k.add(cyl(0.05, 0.05, 0.5, 5), C.gold, { x: s * 0.65, y: 0.35, z }); }
  k.add(softBox(1.5, 0.5, 2.8, 0.2), C.berry, { y: 0.8 }); k.add(softBox(1.52, 1, 0.35, 0.16), C.berry, { y: 1.25, z: -1.25, rx: -0.2 }); k.add(softBox(1.48, 0.75, 0.3, 0.14), C.berry, { y: 1.15, z: 1.3, rx: 0.35 });
  k.add(softBox(1.3, 0.3, 0.8, 0.12), '#f7faff', { y: 1.1, z: 0.35 });
  k.add(orb(0.72, 12, 9), '#8a5a3a', { y: 1.65, z: -0.75 }); k.add(cyl(0.34, 0.2, 0.4, 9), '#8a5a3a', { y: 2.42, z: -0.75 }); k.add(ring(0.23, 0.05, 5, 10), C.gold, { y: 2.24, z: -0.75, rx: Math.PI / 2 });
}

function station(k, smoke) {
  k.add(chip(17, 0.7, 5.4, 0.12), C.stone, { y: 0.33 }); k.add(chip(17.1, 0.16, 0.5, 0.06), '#f4f7fd', { y: 0.7, z: 2.5, finished: true }); k.add(snowPillow(7.6, 1.7, 0.35, 3, 8), C.snow, { x: 4.4, y: 0.72, z: -1.75 });
  const teal = { color: C.teal, tint: 0 };
  k.at({ x: -3.6, y: 0.65, z: -1 }, () => {
    storey(k, 6, 2.8, 0.05, 2.95, { ...teal, at: { 0: [-1.8, 0, 1.8], 2: [-1.8, 1.8] } });
    for (const s of [0, 2]) wins(k, s, 1.4, [-1.8, 1.8], 1.6, { w: 0.7, h: 1.2, shutterColor: C.berry, shutterTint: 0 });
    onWall(k, 0, 1.4, 0, 0.06, () => doorUnit(k, { steps: 0, tint: 0, color: C.berry, lamps: false }));
    k.at({ ry: Math.PI / 2 }, () => gable(k, 2.8, 6, 2.97, 1.37, { ...teal, sides: [1, 3] }));
    k.next(0.3); let surf; k.at({ ry: Math.PI / 2 }, () => { surf = turned(gableRoof(k, 2.8, 6, 3, 1.4, { seed: 71, over: 0.5, lo: 0.4, t: 0.55 })); });
    chimney(k, -2, -0.85, surf, 5.6, smoke);
  });
  for (const x of [1.4, 4.6, 7.8]) { k.next(); k.add(cyl(0.1, 0.13, 2.8, 7), C.trim, { x, y: 2.08, z: 0.6 }); }
  k.next(); k.add(chip(7, 0.2, 2.6, 0.07), C.berry, { x: 4.9, y: 3.6, z: 0.6, finished: true }); k.add(snowPillow(6.9, 2.6, 0.55, 6, 8), C.snow, { x: 4.9, y: 3.9, z: 0.6 });
  k.next(); for (const s of [-1, 1]) k.at({ x: 4.9, y: 4.85, z: 0.6 + s * 0.1, ry: s > 0 ? 0 : Math.PI }, () => sign(k, "Wajiha's Town", 4.6, 0.8, C.berry));
  for (let i = 0; i < 12; i++) k.bulb(1.6 + i * 0.6, 3.4, 1.95, i);
  k.paint();
}

export function rinkIce() { return rink(new Kit(99)); }
// Each landmark is its own model so it can be culled and simplified separately. t0: when its first block falls.
export const LANDMARKS = [
  [{ x: 0, z: -54.6, ry: 0 }, chapel], [{ x: -31, z: -41, ry: 0.62 }, inn], [{ x: 32, z: -41, ry: -0.55 }, workshop], [STATION, station], [{}, rinkFence],
  ...STALL_ANGLES.map((a, i) => { const p = polar(a, 25.4); return [{ ...p, ry: facing(p) }, (k) => stall(k, i)]; }),
].map(([p, fn], i) => ({ at: p.x === undefined ? RINK : p, make: (smoke, t0 = 0) => {
  const local = [], k = new Kit(90 + i).begin({ t0 });
  k.O = p.x === undefined ? null : new THREE.Matrix4().makeRotationY(p.ry || 0).setPosition(p.x, 0, p.z);
  fn(k, local);
  const m = new THREE.Matrix4().makeRotationY(p.ry || 0);
  local.forEach((s) => { const v = new THREE.Vector3(...s).applyMatrix4(m); smoke?.push([v.x + p.x, v.y, v.z + p.z, k.done]); });
  return k;
} }));
