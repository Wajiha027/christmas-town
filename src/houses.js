// Six two-storey house types. Each is a sequence of blocks (see Kit.begin / Kit.next) that lands from the ground up:
// stone base, wall blocks floor by floor, gables, snowy roof, chimney; then paint, lights and presents.
import * as THREE from 'three';
import { Kit, C, lod, chip, cyl, softBox, snowPillow, gableRoof, planks, gablePlanks, stoneBase, cornerBoards, storey, gable, floor, panelTime, turned, present, windowUnit, doorUnit, hood, chimney, railing } from './kit.js';

const B = 0.6, S = 2.75, EAVE = B + S * 2; // base, storey, eaves height
const Y1 = B + 1.52, Y2 = B + S + 1.45;
const F1 = [B + 0.2, B + S - 0.12], F2 = [B + S + 0.12, EAVE - 0.3];
const quarter = Math.PI / 2, TH = 0.2;

// Fix something to a wall. side: 0 front, 1 right, 2 back, 3 left. It becomes part of the wall block it sits in.
export const onWall = (k, side, off, u, y, fn) => {
  const go = () => k.at({ ry: side * quarter }, () => k.at({ x: u, y, z: off }, fn)), t = panelTime(k, side, off, u, y);
  t === undefined ? go() : k.as(t, go);
};
export const wins = (k, side, off, us, y, opt = {}) => us.forEach((u) => onWall(k, side, off, u, y, () => windowUnit(k, opt.w || 0.95, opt.h || 1.3, opt)));

const start = (seed) => new Kit(seed).begin();
const sill = (k, w, d) => k.add(chip(w - 0.06, 0.22, d - 0.06, 0.04), C.wood, { y: B + 0.09 }); // ground floor boards

// Lights go up after the paint; presents last of all.
function finish(k, gifts) {
  k.paint(() => gifts.forEach(([x, z, s, c, r]) => { k.next(0.1); present(k, x, z, s, c, r, 0.14); }));
  return k;
}

// cross: distance from the middle to the wall it crosses. There the log is notched to half height, as in a real cabin.
export function logX(k, len, r, x, y, z, ry, cross) {
  k.at({ x, y, z, ry }, () => {
    const c = k.r() < 0.3 ? '#99663f' : C.log, mid = cross ? cross * 2 - 0.5 : len;
    k.add(cyl(r, r, mid, 8, !cross), c, { rz: quarter, jit: 0.22 });
    if (cross) for (const s of [-1, 1]) { const o = len / 2 - cross - 0.25; k.add(new THREE.BoxGeometry(0.52, 0.2, 0.4), C.logDark, { x: s * cross }); k.add(cyl(r, r, o, 8), c, { x: s * (cross + 0.25 + o / 2), rz: quarter }); }
    if (!lod.low) for (const s of [-1, 1]) k.add(cyl(r * 0.93, r * 0.93, 0.04, 8), C.logEnd, { x: (s * len) / 2, rz: quarter });
  });
}
// Courses of logs: front and back pair, then the two sides, half a log higher, notched at the corners.
export function logWalls(k, w, d, y0, y1, sides = 0) { // sides: how many of the top side logs to leave out under the slope
  const rows = Math.round((y1 - y0) / 0.4324), h = (y1 - y0) / rows, skip = lod.low ? 2 : 1, r = 0.235;
  for (let i = 0; i < rows; i++) {
    const y = y0 + h * (i + 0.5);
    for (const s of [1, -1]) { k.next(0.042); if (i % skip === 0) lod.low ? logBig(k, w - 0.5, 0, y, (s * d) / 2, 0, h, Math.min(2, rows - i), sides && i + 2 >= rows ? 0 : w / 2) : logX(k, sides && i === rows - 1 ? w - 0.5 : w + 0.8, r, 0, y - h * 0.25, (s * d) / 2, 0, sides && i === rows - 1 ? 0 : w / 2); }
    if (i < rows - sides) for (const s of [1, -1]) { k.next(0.042); if (i % skip === 0) lod.low ? logBig(k, i + 2 >= rows ? d - 0.3 : d + 0.8, (s * w) / 2, y + h * 0.5, 0, quarter, h, Math.min(2, rows - sides - i)) : logX(k, i === rows - 1 ? d - 0.3 : d + 0.8, r, (s * w) / 2, y + h * 0.25, 0, quarter, i === rows - 1 ? 0 : d / 2); }
  }
}
const logBig = (k, len, x, y, z, ry, h, n, cross) => k.at({ x, y: y + ((n - 1) * h) / 2 - h * 0.25, z, ry }, () => {
  k.add(chip(len, h * n * 0.97, 0.44), C.log, { jit: 0.3 });
  if (cross) for (const s of [-1, 1]) k.add(chip(0.14, h * n * 0.9, 0.42), C.log, { x: s * (cross + 0.32) });
});
function logGable(k, w, d, y, rise, up) { // up: height of the first log above the eaves, in logs
  const n = Math.round(rise / 0.4324), h = rise / n;
  const times = [];
  for (let i = 0; i < n; i++) {
    const l = w * (1 - (i + up + 0.75) / n);
    for (const s of [1, -1]) {
      const t = k.next(0.05); times.push(t);
      if (l > 0.4) lod.low ? k.add(chip(l, h * 0.97, 0.42), C.log, { y: y + h * (i + up), z: (s * d) / 2, jit: 0.3 }) : logX(k, l, 0.235, 0, y + h * (i + up), (s * d) / 2, 0);
    }
  }
  return times;
}
export const atticRound = (k, z, y) => k.at({ y, z }, () => {
  k.add(cyl(0.42, 0.42, 0.08, 14), C.glow, { rx: quarter, glow: 0.85 });
  k.add(chip(0.07, 0.8, 0.14, 0.02), C.trim); k.add(chip(0.8, 0.07, 0.13, 0.02), C.trim);
  for (let i = 0; i < 12 && !lod.low; i++) k.at({ rz: (i * Math.PI) / 6 }, () => k.add(chip(0.27, 0.15, 0.2, 0.04), C.trim, { y: 0.47 }));
});
const round = (k, off, y) => k.as(panelTime(k, 0, off, 0, y) ?? k.now, () => atticRound(k, off + 0.05, y));

// A: side gable, dormer, columned porch
function typeA(smoke) {
  const k = start(11), w = 8, d = 6.2, rise = 2.7;
  stoneBase(k, w, d, B); sill(k, w, d); k.add(chip(2.5, 0.18, 1.4, 0.05), C.wood, { y: B - 0.08, z: d / 2 + 0.9 });
  storey(k, w, d, ...F1, { at: { 0: [-2.45, 0, 2.45], 1: [0], 2: [-2.2, 2.2], 3: [0] } });
  wins(k, 0, d / 2, [-2.45, 2.45], Y1, { w: 1.15, box: true }); wins(k, 2, d / 2, [-2.2, 2.2], Y1); for (const s of [1, 3]) wins(k, s, w / 2, [0], Y1);
  onWall(k, 0, d / 2, 0, B + 0.05, () => doorUnit(k));
  k.next(); k.at({ y: B, z: d / 2 }, () => hood(k, 2.5, 1.4, 2.6));
  floor(k, w, d, B + S);
  storey(k, w, d, ...F2, { at: { 0: [-2.5, 0, 2.5], 1: [-1.4, 1.4], 2: [-2.4, 0, 2.4], 3: [-1.4, 1.4] } });
  wins(k, 0, d / 2, [-2.5, 0, 2.5], Y2); wins(k, 2, d / 2, [-2.4, 0, 2.4], Y2); for (const s of [1, 3]) wins(k, s, w / 2, [-1.4, 1.4], Y2);
  floor(k, w, d, EAVE - 0.17, 0.25, 0.12);
  k.at({ ry: quarter }, () => gable(k, d, w, EAVE - 0.03, rise, { sides: [1, 3] }));
  for (const s of [1, 3]) wins(k, s, w / 2, [0], EAVE + 1, { w: 0.7, h: 0.8, shutters: false });
  k.next(0.3); let surf;
  k.at({ ry: quarter }, () => { surf = turned(gableRoof(k, d, w, EAVE, rise, { eaves: true, seed: 3 })); });
  k.at({ y: EAVE + 0.35, z: d / 2 - 1 }, () => { // the dormer is part of the roof
    planks(k, 1.8, 2, 0, 1.55, '#fff', 1); cornerBoards(k, 1.8, 2, 0, 1.55);
    gablePlanks(k, 1.8, 2, 1.55, 0.8, '#fff', 1); gableRoof(k, 1.8, 2, 1.55, 0.8, { over: 0.35, lo: 0.29, t: 0.4, lights: false, icicles: false });
    k.at({ y: 0.95, z: 1.02 }, () => windowUnit(k, 0.8, 0.95, { shutters: false }));
  });
  chimney(k, -2.4, -1.3, surf, EAVE + 3.6, smoke);
  return finish(k, [[1.65, 5.35, 0.62, C.berry, '#fff'], [1.75, 6, 0.44, '#2f7d57', C.gold], [-1.65, 5.4, 0.55, '#3f8fd0', '#fff']]);
}

// B: front gable, bay window
function typeB(smoke) {
  const k = start(12), w = 6.6, d = 7.8, rise = 3.2;
  stoneBase(k, w, d, B); sill(k, w, d);
  storey(k, w, d, ...F1, { at: { 0: [-1.7, 1.6], 1: [-2, 2], 2: [0], 3: [-2, 2] } });
  for (const s of [1, 3]) wins(k, s, w / 2, [-2, 2], Y1); wins(k, 2, d / 2, [0], Y1);
  onWall(k, 0, d / 2, -1.7, B + 0.05, () => doorUnit(k));
  k.next(); k.at({ x: 1.6, y: B, z: d / 2 + 0.04 }, () => { // bay
    k.add(chip(2.5, 0.85, 0.95, 0.08), '#fff', { y: 0.42, z: 0.48, tint: 1 });
    k.add(chip(2.7, 0.14, 1.1, 0.05), C.trim, { y: 0.9, z: 0.55 });
    k.add(chip(2.3, 1.45, 0.84, 0.03), C.glow, { y: 1.62, z: 0.43, glow: 0.85 });
    for (const x of [-1.2, -0.42, 0.42, 1.2]) k.add(chip(0.15, 1.5, 0.15, 0.04), C.trim, { x, y: 1.62, z: 0.88 });
    k.add(chip(2.4, 0.09, 0.09, 0.03), C.trim, { y: 1.75, z: 0.88 });
    k.add(chip(2.8, 0.22, 1.15, 0.06), C.trim, { y: 2.42, z: 0.58 });
    k.add(softBox(2.75, 0.4, 1.12, 0.18, { nx: 3 }), C.snow, { y: 2.66, z: 0.59 });
  });
  k.next(); k.at({ x: -1.7, y: B, z: d / 2 + 0.03 }, () => hood(k, 2, 1.2, 2.6));
  floor(k, w, d, B + S);
  storey(k, w, d, ...F2, { at: { 0: [-1.65, 1.65], 1: [-2.4, 0, 2.4], 2: [-1.5, 1.5], 3: [-2.4, 0, 2.4] } });
  wins(k, 0, d / 2, [-1.65, 1.65], Y2 + 0.12, { w: 1.05, h: 1.1 }); for (const s of [1, 3]) wins(k, s, w / 2, [-2.4, 0, 2.4], Y2); wins(k, 2, d / 2, [-1.5, 1.5], Y2);
  floor(k, w, d, EAVE - 0.17, 0.25, 0.12);
  gable(k, w, d, EAVE - 0.03, rise); round(k, d / 2, EAVE + 1.25);
  k.next(0.3); const surf = gableRoof(k, w, d, EAVE, rise, { eaves: true, seed: 4 });
  chimney(k, 1.9, -1.8, surf, EAVE + 3.9, smoke);
  return finish(k, [[-1.6, 5.85, 0.55, '#3f8fd0', '#fff'], [1.6, 5.75, 0.6, C.berry, C.gold], [0.82, 6.05, 0.42, '#2f7d57', '#fff']]);
}

// C: L-shaped with a gabled front wing and corner porch
function typeC(smoke) {
  const k = start(13), w = 8.6, d = 5.4, rise = 2.5, ww = 3.8, wd = 2.4, wx = -1.55, wz = d / 2 + wd / 2 + 0.02;
  const wing = (fn) => k.at({ x: wx, z: wz }, fn), front = { sides: [3, 1, 0], corners: [[-1, 1], [1, 1]] };
  stoneBase(k, w, d, B); sill(k, w, d); wing(() => { stoneBase(k, ww, wd, B, 1.9, 0.17); sill(k, ww, wd); });
  k.at({ x: 2, z: d / 2 }, () => {
    k.add(chip(3.75, 0.2, 1.9, 0.06), C.wood, { x: 0.42, y: B - 0.06, z: 1.03 });
    for (let i = 0; i < 3; i++) k.add(chip(1.7, 0.2, 0.42, 0.05), C.stone, { x: -0.75, y: 0.44 - i * 0.18, z: 2.2 + i * 0.36 });
  });
  storey(k, w, d, ...F1, { at: { 0: [-1.9, 1.3, 3.15], 1: [0], 2: [-2.2, 2.2], 3: [0] } });
  wins(k, 0, d / 2, [3.14], Y1, { w: 0.8 }); wins(k, 2, d / 2, [-2.2, 2.2], Y1); for (const s of [1, 3]) wins(k, s, w / 2, [0], Y1);
  onWall(k, 0, d / 2, 1.35, B + 0.05, () => doorUnit(k, { steps: 0, lamps: false }));
  wing(() => { storey(k, ww, wd, ...F1, front); wins(k, 0, wd / 2, [0], Y1, { w: 1.52 }); });
  k.next(); k.at({ x: 2, z: d / 2 }, () => { // porch: posts, railing and roof in one
    for (const x of [-1.2, 0.3, 2]) k.add(cyl(0.1, 0.12, 2.5, 8), C.trim, { x, y: B + 1.28, z: 1.85 });
    k.at({ x: 1.15, y: B + 0.03, z: 1.86 }, () => railing(k, 1.6, 0.8));
    k.add(chip(3.72, 0.24, 1.9, 0.07), C.trim, { x: 0.42, y: B + 2.62, z: 1.2 });
    k.add(snowPillow(3.62, 1.76, 0.42, 3), C.snow, { x: 0.42, y: B + 2.9, z: 1.22 });
    for (let i = 0; i < 7; i++) k.bulb(-0.98 + i * 0.51, B + 2.48, 2.3, i);
  });
  floor(k, w, d, B + S); wing(() => { k.add(chip(ww + 0.24, 0.23, wd - 0.12, 0.07), C.trim, { y: B + S, z: 0.18 }); });
  storey(k, w, d, ...F2, { at: { 0: [-1.9, 1.45, 3.25], 1: [0], 2: [-2.7, 0, 2.7], 3: [0] } });
  wins(k, 0, d / 2, [1.4, 3.16], Y2 + 0.14, { w: 0.7, h: 1.05 }); wins(k, 2, d / 2, [-2.7, 0, 2.7], Y2); for (const s of [1, 3]) wins(k, s, w / 2, [0], Y2);
  wing(() => { // side walls stop under the main eaves; their tops come down with the roof
    storey(k, ww, wd, F2[0], 4.95, { sides: [3, 1], corners: [] }); storey(k, ww, wd, ...F2, { ...front, sides: [0] }); wins(k, 0, wd / 2, [0], Y2, { w: 1.5, box: true });
  });
  floor(k, w, d, EAVE - 0.17, 0.25, 0.12); wing(() => { k.add(chip(ww + 0.16, 0.24, 0.32, 0.07), C.trim, { y: EAVE - 0.17, z: wd / 2 - 0.04 }); });
  k.at({ ry: quarter }, () => gable(k, d, w, EAVE - 0.03, rise, { sides: [1, 3] }));
  wing(() => { gable(k, ww, wd, EAVE - 0.03, 2.03, { ends: [1] }); round(k, wd / 2, EAVE + 0.75); });
  k.next(0.3); let surf;
  k.at({ ry: quarter }, () => { surf = turned(gableRoof(k, d, w, EAVE, rise, { eaves: (x) => Math.abs(x - wx) > ww / 2 + 0.75, seed: 7 })); });
  wing(() => { for (const s of [-1, 1]) k.add(chip(TH, EAVE - 5, wd - 0.42, 0.05), '#fff', { x: s * (ww / 2 - TH / 2), z: -0.04, y: (EAVE + 4.97) / 2 - 0.03, tint: 1 }); });
  k.at({ x: wx, z: wz - 1 }, () => gableRoof(k, ww, wd + 2, EAVE, 2.05, { over: 0.38, lo: 0.45, seed: 19, t: 0.64, icicles: false, back: (x) => (rise - 2.05 + x * (2.05 / (ww / 2))) / (rise / (d / 2)) - (wz - 1) - 0.08 }));
  chimney(k, 2.7, -1.1, surf, EAVE + 3.4, smoke);
  return finish(k, [[2.6, 5.98, 0.46, C.berry, '#fff'], [3.25, 6, 0.42, '#3f8fd0', '#fff']]);
}

// D: jettied upper storey with white timber framing and a wide balcony
function typeD(smoke) {
  const k = start(14), w = 7, d = 6.8, rise = 3.4, lw = w - 0.5, ld = d - 0.7;
  stoneBase(k, lw, ld, B); sill(k, lw, ld);
  storey(k, lw, ld, ...F1, { at: { 0: [-1.98, 0, 1.98], 1: [-1.4, 1.4], 2: [-1.5, 1.5], 3: [-1.4, 1.4] } });
  onWall(k, 0, ld / 2, 0, B + 0.05, () => doorUnit(k));
  wins(k, 0, ld / 2, [-1.98, 1.98], Y1, { w: 0.7 }); wins(k, 2, ld / 2, [-1.5, 1.5], Y1 - 0.16); for (const s of [1, 3]) wins(k, s, lw / 2, [-1.4, 1.4], Y1);
  k.at({ z: 0.2 }, () => {
    floor(k, w, d, B + S);
    for (const s of [-1, 1]) for (let i = -3; i <= 3; i++) k.add(chip(0.2, 0.24, 0.3, 0.06), C.trim, { x: i * 0.92, y: B + S - 0.2, z: s * (d / 2 - 0.02) });
    k.next(); k.at({ y: B + S + 0.05, z: d / 2 + 0.72 }, () => { // balcony hangs in front of the wall to come
      k.add(chip(4.4, 0.18, 1.14, 0.06), C.trim); k.at({ z: 0.45, y: 0.05 }, () => railing(k, 4.3));
      for (const x of [-1, 1]) k.at({ x: x * 2.12, z: 0.06, y: 0.05, ry: quarter }, () => railing(k, 0.62));
      for (let i = 0; i < 9; i++) k.bulb(-2 + i * 0.5, 0.7, 0.72, i);
    });
    storey(k, w, d, ...F2, { at: { 0: [-2.3, 0, 2.3], 1: [-1.8, 1.4], 2: [-1.8, 1.8], 3: [-1.8, 1.4] } });
    wins(k, 0, d / 2, [-2.3, 2.3], Y2 + 0.05, { w: 0.85 }); wins(k, 2, d / 2, [-1.8, 1.8], Y2); for (const s of [1, 3]) wins(k, s, w / 2, [-1.8, 1.4], Y2);
    onWall(k, 0, d / 2, 0, B + S + 0.13, () => doorUnit(k, { h: 2.05, w: 1.1, steps: 0, lamps: false }));
    floor(k, w, d, EAVE - 0.17, 0.25, 0.12);
    gable(k, w, d, EAVE - 0.03, rise, { face: () => {
      k.add(chip(0.18, rise - 0.7, 0.14, 0.04), C.trim, { y: EAVE + rise / 2 - 0.25, z: 0.05 });
      for (const e of [-1, 1]) k.add(chip(0.17, 1.9, 0.12, 0.04), C.trim, { x: e * 0.95, y: EAVE + 0.98, z: 0.04, rz: e * 0.66 });
    } });
    k.next(0.3); const surf = gableRoof(k, w, d, EAVE, rise, { eaves: true, seed: 12, over: 0.8 });
    chimney(k, -1.9, -1.6, surf, EAVE + 4, smoke, C.stone);
  });
  return finish(k, [[-1.7, 5.75, 0.58, '#2f7d57', '#fff'], [-1.1, 6.05, 0.42, C.berry, C.gold], [1.65, 5.75, 0.56, C.gold, C.berry]]);
}

// E: log cabin, side gable, full-width porch
function typeE(smoke) {
  const k = start(15), w = 7.8, d = 5.8, rise = 2.6, f = d / 2 + 0.26;
  stoneBase(k, w + 0.2, d + 0.2, B); sill(k, w - 0.5, d - 0.5);
  k.at({ y: B, z: f }, () => { k.add(chip(w + 0.4, 0.2, 1.9, 0.06), C.wood, { y: -0.08, z: 1.02 }); for (let i = 0; i < 3; i++) k.add(chip(1.8 + i * 0.3, 0.2, 0.42, 0.06), C.stone, { y: -0.16 - i * 0.18, z: 2.2 + i * 0.36 }); });
  const mid = B + S + 0.05;
  logWalls(k, w, d, B + 0.12, mid);
  const put = (side, off, us, y, o) => us.forEach((u) => { k.next(0.05); wins(k, side, off, [u], y, o); });
  put(0, f, [-2.4, 2.4], Y1, { w: 1 }); put(2, f, [-2.2, 2.2], Y1); for (const s of [1, 3]) put(s, w / 2 + 0.26, [0], Y1 + 0.06);
  k.next(0.05); k.at({ y: B + 0.05, z: f }, () => doorUnit(k, { steps: 0 }));
  k.next(); k.at({ y: B + 0.02, z: f }, () => { // porch
    for (const x of [-3.8, -1.35, 1.35, 3.8]) k.add(cyl(0.15, 0.17, 2.5, 8), C.log, { x, y: 1.25, z: 1.75 });
    for (const x of [-1, 1]) k.at({ x: x * 2.57, z: 1.76, y: 0.02 }, () => railing(k, 2.1, 0.85));
    k.add(chip(w + 0.8, 0.24, 2.06, 0.08), C.trim, { y: 2.6, z: 1.1 });
    k.add(snowPillow(w + 0.7, 2, 0.42, 8, 9), C.snow, { y: 2.88, z: 1.12 });
    for (let i = 0; i < 15; i++) k.bulb(-3.95 + i * 0.565, 2.42, 2.3, i);
  });
  logWalls(k, w, d, mid, EAVE);
  put(0, f, [-2.4, 0, 2.4], Y2 + 0.02, { h: 1.1 }); put(2, f, [-2.2, 2.2], Y2); for (const s of [1, 3]) put(s, w / 2 + 0.26, [-1.3, 1.3], Y2);
  k.at({ ry: quarter }, () => logGable(k, d, w, EAVE, rise, 0.75));
  k.next(0.3); let surf; k.at({ ry: quarter }, () => { surf = turned(gableRoof(k, d, w, EAVE, rise, { eaves: true, seed: 21, color: '#5a4238', over: 0.8, t: 0.7 })); });
  chimney(k, 2.5, -1, surf, EAVE + 3.6, smoke, C.stone);
  return finish(k, [[1.75, 5.85, 0.56, C.berry, '#fff'], [2.35, 6.0, 0.42, '#3f8fd0', C.gold], [-1.8, 5.85, 0.54, '#2f7d57', '#fff']]);
}

// F: tall log chalet, front gable with a deep roof and balcony
function typeF(smoke) {
  const k = start(16), w = 6.8, d = 7, rise = 3.3, f = d / 2 + 0.26, mid = B + S - 0.12;
  stoneBase(k, w + 0.2, d + 0.2, B); sill(k, w - 0.5, d - 0.5);
  for (let i = 0; i < 12; i++) k.add(cyl(0.165, 0.165, 0.9, 7), i % 3 ? C.logEnd : C.log, { x: -w / 2 - 0.98, y: 0.28 + Math.floor(i / 4) * 0.34, z: -1.6 + (i % 4) * 0.36, rz: quarter });
  k.add(softBox(1, 0.25, 1.6, 0.12), C.snow, { x: -w / 2 - 0.98, y: 1.24, z: -1.05 });
  logWalls(k, w, d, B + 0.12, mid);
  const put = (side, off, us, y, o) => us.forEach((u) => { k.next(0.05); wins(k, side, off, [u], y, o); });
  put(0, f, [2.05, -2.05], Y1, { h: 1.15 }); put(2, f, [-1.6, 1.6], Y1); for (const s of [1, 3]) put(s, w / 2 + 0.26, [-1.8, 1.8], Y1);
  k.next(0.05); k.at({ y: B + 0.05, z: f }, () => doorUnit(k));
  k.next(); k.at({ y: B + S - 0.02, z: f + 0.06 }, () => { // balcony
    k.add(chip(w - 0.6, 0.2, 1.24, 0.06), C.wood, { z: 0.64 });
    k.at({ z: 1.15, y: 0.06 }, () => railing(k, w - 0.7, 0.9));
    for (const s of [-1, 1]) k.at({ x: s * (w / 2 - 0.36), z: 0.56, y: 0.06, ry: quarter }, () => railing(k, 1, 0.9));
    for (let i = 0; i < 13; i++) k.bulb(-2.94 + i * 0.49, -0.18, 1.42, i);
  });
  logWalls(k, w, d, mid, EAVE, 1);
  k.next(0.05); k.at({ y: B + S + 0.1, z: f }, () => doorUnit(k, { h: 2, w: 1, steps: 0, lamps: false }));
  put(0, f, [-1.87, 1.87], Y2 + 0.05); put(2, f, [-1.6, 1.6], Y2); for (const s of [1, 3]) put(s, w / 2 + 0.26, [-2, 1.6], Y2 - 0.12, { h: 1.2 });
  logGable(k, w, d, EAVE, rise, 0.25);
  k.next(0.05); atticRound(k, f + 0.12, EAVE + 1.2);
  k.next(0.3); const surf = gableRoof(k, w, d, EAVE, rise, { eaves: true, seed: 31, over: 1, lo: 1.15, t: 0.72, color: '#5a4238' });
  chimney(k, 1.8, -2, surf, EAVE + 4, smoke, C.stone);
  return finish(k, [[-1.7, 5.65, 0.6, C.berry, C.gold], [1.65, 5.6, 0.55, '#3f8fd0', '#fff'], [1.3, 6.1, 0.4, '#2f7d57', '#fff']]);
}

export const HOUSE_TYPES = [typeA, typeB, typeE, typeC, typeD, typeF];
