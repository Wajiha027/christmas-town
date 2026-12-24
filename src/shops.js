// The High Street: eight little shops with striped awnings and painted signs.
import * as THREE from 'three';
import { Kit, C, lod, buildable, rng, chip, softBox, cyl, orb, ball, ring, lathe, tube, gableRoof, planks, gablePlanks, stoneBase, storey, gable, floor, turned, present, windowUnit, doorUnit, chimney } from './kit.js';
import { onWall, wins } from './houses.js';
import { HIGH } from './layout.js';

// ---- Hand-painted signs: one shared atlas, letters drawn one at a time with a wobbly brush ----
const ROWS = 16, signs = [];
export function sign(k, text, w, h, bg = C.berry, fg = '#fff7e8') {
  k.add(chip(w + 0.24, h + 0.24, 0.16, 0.06), C.wood, { z: -0.06 });
  k.add(chip(w + 0.3, 0.16, 0.24, 0.07), C.snow, { y: h / 2 + 0.16, z: -0.05 });
  if (!lod.low) signs.push({ text, bg, fg, w, h, mx: k.world(), k, t: k.now });
}
export function signMesh() {
  const W = 1024, H = 160, cv = document.createElement('canvas'), r = rng(9);
  cv.width = W; cv.height = H * ROWS;
  const g = cv.getContext('2d'), pos = [], uv = [], idx = [], bld = [], v = new THREE.Vector3(), rowOf = new Map();
  for (const s of signs) {
    if (!rowOf.has(s.text)) {
      const row = rowOf.size; rowOf.set(s.text, row);
      g.save(); g.translate(0, row * H); g.beginPath(); g.rect(0, 0, W, H); g.clip();
      g.fillStyle = s.bg; g.fillRect(0, 0, W, H);
      for (let i = 0; i < 70; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.06)'; g.fillRect(r() * W - 150, r() * H, 200 + r() * 500, 1 + r() * 5); }
      g.strokeStyle = s.fg; g.lineWidth = 4; g.globalAlpha = 0.85; g.beginPath();
      for (let i = 0; i <= 80; i++) { const p = (i / 80) * 4, e = p | 0, f = p - e, j = () => (r() - 0.5) * 2.5, a = 15; const q = [[a + f * (W - 2 * a), a], [W - a, a + f * (H - 2 * a)], [W - a - f * (W - 2 * a), H - a], [a, H - a - f * (H - 2 * a)]][Math.min(e, 3)]; g.lineTo(q[0] + j(), q[1] + j()); }
      g.closePath(); g.stroke(); g.globalAlpha = 1;
      let size = 104; g.textBaseline = 'middle'; g.textAlign = 'center';
      const font = () => (g.font = `800 ${size}px Figtree`); font();
      const wide = () => [...s.text].reduce((a, c) => a + g.measureText(c).width + 2, 0);
      while (wide() > W - 190) { size -= 2; font(); }
      let x = W / 2 - wide() / 2;
      for (const ch of s.text) {
        const cw = g.measureText(ch).width + 2;
        g.save(); g.translate(x + cw / 2, H / 2 + 5 + (r() - 0.5) * 7); g.rotate((r() - 0.5) * 0.09); g.scale(1 + (r() - .5) * .06, 1 + (r() - .5) * .08);
        g.fillStyle = 'rgba(10,20,45,.38)'; g.fillText(ch, 4, 5); g.fillStyle = s.fg; g.fillText(ch, 0, 0); g.restore();
        x += cw;
      }
      g.fillStyle = s.bg; g.globalAlpha = 0.13; // dry-brush streaks through the lettering
      for (let i = 0; i < 26; i++) g.fillRect(r() * W, 28 + r() * (H - 56), 40 + r() * 160, 1 + r() * 2);
      g.globalAlpha = 1;
      for (const e of [48, W - 48]) { // painted holly
        g.fillStyle = '#4fae6a'; for (const a of [-0.6, 0.6]) { g.save(); g.translate(e, H / 2 - 6); g.rotate(a); g.beginPath(); g.ellipse(0, -14, 9, 21, 0, 0, 7); g.fill(); g.restore(); }
        g.fillStyle = s.bg === C.berry || s.bg === C.red ? '#ffd277' : '#ff6b6b'; for (const [a, b] of [[-8, 9], [8, 9], [0, 21]]) { g.beginPath(); g.arc(e + a, H / 2 + b, 7.5, 0, 7); g.fill(); }
      }
      g.restore();
    }
    const row = rowOf.get(s.text), b = pos.length / 3, v0 = 1 - (row + 1) / ROWS, v1 = 1 - row / ROWS;
    for (const [x, y, uu, vv] of [[-1, -1, 0, v0], [1, -1, 1, v0], [1, 1, 1, v1], [-1, 1, 0, v1]]) {
      v.set((x * s.w) / 2, (y * s.h) / 2, 0.04).applyMatrix4(s.mx); pos.push(v.x, v.y, v.z); uv.push(uu, vv); bld.push(s.t + s.k.t0, 1, s.k.H, s.k.paintAt + s.k.t0);
    }
    idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setAttribute('aBuild', new THREE.Float32BufferAttribute(bld, 4));
  geo.setIndex(idx); geo.computeVertexNormals();
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16;
  return new THREE.Mesh(geo, buildable(new THREE.MeshLambertMaterial({ map: t, emissive: '#fff', emissiveMap: t, emissiveIntensity: 0.3 }), (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance *= vPaint * uLights;');
  }));
}

// Curved striped awning with scalloped edge, hung from y=0 at the wall (z=0).
export function awning(k, w, drop, out, colour, n = 12) {
  const sw = w / n, q = 5;
  for (let i = 0; i < n; i++) {
    const pos = [], nor = [], idx = [], x0 = -w / 2 + i * sw, x1 = x0 + sw;
    for (let j = 0; j <= q; j++) {
      const t = j / q, y = -drop * (t * 0.55 + t * t * 0.45), z = out * t, m = (-drop * (0.55 + t * 0.9)) / out, l = Math.hypot(m, 1);
      for (const x of [x0, x1]) { pos.push(x, y, z); nor.push(0, 1 / l, -m / l); }
      if (j < q) { const b = j * 2; idx.push(b, b + 2, b + 1, b + 1, b + 2, b + 3); }
    }
    const b = pos.length / 3; // scallop
    pos.push((x0 + x1) / 2, -drop, out); nor.push(0, 0.3, 0.95);
    for (let j = 0; j <= 7; j++) { const a = Math.PI + (Math.PI * j) / 7; pos.push((x0 + x1) / 2 + (Math.cos(a) * sw) / 2, -drop + Math.sin(a) * sw * 0.62, out + 0.02); nor.push(0, 0.1, 1); }
    for (let j = 0; j < 7; j++) idx.push(b, b + 1 + j, b + 2 + j);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx);
    k.add(g, i % 2 ? '#f8fbff' : colour);
  }
  k.add(softBox(w + 0.1, 0.24, 0.6, 0.11, { nx: 5 }), C.snow, { y: 0.04, z: 0.24, rx: 0.3 });
}

const EMBLEMS = {
  loaf(k) { k.add(softBox(1.7, 0.85, 0.8, 0.38, { k: 3 }), '#c9823f'); for (const x of [-0.45, 0, 0.45]) k.add(chip(0.12, 0.08, 0.7, 0.03), '#f1cd94', { x, y: 0.42, ry: 0.5 }); },
  mug(k) {
    k.add(lathe([[0, -0.55], [0.5, -0.55], [0.58, -0.45], [0.62, 0.5], [0.55, 0.55], [0.5, 0.42], [0, 0.42]], 16), '#d23b46');
    k.add(cyl(0.52, 0.52, 0.05, 14), '#5b3322', { y: 0.44 }); k.add(ring(0.32, 0.09, 6, 12), '#d23b46', { x: 0.72 });
    for (const [x, z] of [[-0.15, 0.1], [0.2, -0.12], [0.1, 0.25]]) k.add(softBox(0.24, 0.2, 0.24, 0.08), '#fff', { x, z, y: 0.54, ry: x * 5 });
  },
  teddy(k) {
    const b = '#b57a45'; k.add(orb(0.5, 12, 9), b, { y: -0.3 }); k.add(orb(0.4, 12, 9), b, { y: 0.4 });
    for (const s of [-1, 1]) { k.add(orb(0.16, 8, 6), b, { x: s * 0.31, y: 0.7 }); k.add(orb(0.2, 8, 6), b, { x: s * 0.36, y: -0.65, z: 0.25 }); k.add(orb(0.16, 8, 6), b, { x: s * 0.52, y: -0.12, z: 0.15 }); k.add(ball(0.05, 0), '#222', { x: s * 0.14, y: 0.48, z: 0.36 }); k.add(chip(0.24, 0.17, 0.1, 0.03), C.berry, { x: s * 0.13, y: 0.06, z: 0.42 }); }
    k.add(orb(0.17, 8, 6), '#e9c79c', { y: 0.32, z: 0.33 }); k.add(ball(0.06, 0), '#222', { y: 0.37, z: 0.49 });
  },
  lolly(k) {
    k.add(cyl(0.6, 0.6, 0.22, 20), '#fff', { rx: Math.PI / 2, y: 0.25 });
    for (let i = 0; i < 6; i++) k.at({ y: 0.25, rz: i * 1.047 }, () => k.add(tube([[0.05, 0, 0.12], [0.28, 0.12, 0.13], [0.42, 0.36, 0.12]], 0.09, 8, 5), i % 2 ? '#e2415a' : '#e2415a'));
    k.add(ring(0.6, 0.1, 6, 20), '#e2415a', { y: 0.25 }); k.add(cyl(0.06, 0.06, 1, 6), '#fff', { y: -0.65 });
  },
  candle(k) {
    k.add(lathe([[0, -0.6], [0.6, -0.6], [0.66, -0.45], [0.3, -0.42], [0, -0.42]], 14), C.gold); k.add(cyl(0.24, 0.27, 1, 12), '#f6f2ff', { y: 0.05 });
    k.add(lathe([[0, 0], [0.13, 0.1], [0.09, 0.28], [0, 0.48]], 8), '#ffbf55', { y: 0.6, glow: 2.6 }); k.add(softBox(0.5, 0.16, 0.5, 0.08), '#fff', { y: 0.53 });
  },
  wool(k) {
    k.add(orb(0.58, 14, 10), '#2f9aa0'); for (let i = 0; i < (lod.low ? 3 : 9); i++) k.add(ring(0.57, 0.045, 4, 16), i % 2 ? '#4fbec2' : '#23838a', { rx: i * 0.7 + 0.2, ry: i * 1.1 });
    for (const s of [-1, 1]) { k.add(cyl(0.04, 0.04, 1.9, 6), '#e4c79d', { rz: s * 0.7, z: -0.2 }); k.add(ball(0.1, 1), C.berry, { x: s * -0.61, y: 0.73, z: -0.2 }); }
  },
  letter(k) {
    k.add(softBox(1.6, 1.05, 0.2, 0.09), '#fdfdff'); for (const s of [-1, 1]) { k.add(chip(0.95, 0.07, 0.08, 0.03), '#b9c6da', { x: s * 0.38, y: 0.18, z: 0.1, rz: s * 0.62 }); }
    k.add(cyl(0.17, 0.17, 0.1, 10), C.berry, { rx: Math.PI / 2, y: -0.06, z: 0.12 });
  },
  book(k) {
    for (const s of [-1, 1]) { k.at({ rz: s * 0.28, x: s * 0.42 }, () => { k.add(chip(0.95, 0.1, 1.1, 0.04), '#2d5fa8', { y: -0.1 }); k.add(softBox(0.86, 0.2, 1, 0.08), '#fffaf0'); for (let i = 0; i < 4; i++) k.add(chip(0.6, 0.03, 0.05, 0.01), '#9aa6bb', { y: 0.1, z: -0.3 + i * 0.2 }); }); }
  },
};

export const SHOPS = [
  { name: 'Loaf Around Bakery', wall: C.mustard, aw: '#c4532a', bg: '#7a3d22', em: 'loaf', roof: 0 },
  { name: 'Nap & Cocoa', wall: C.teal, aw: C.red, bg: C.berry, em: 'mug', roof: 1 },
  { name: 'Do Nothing Toys', wall: C.red, aw: '#2d7f4b', bg: '#1f5a43', em: 'teddy', roof: 0 },
  { name: 'Huss Huss Sweets', wall: C.sky, aw: '#e0486a', bg: '#a52349', em: 'lolly', roof: 2 },
  { name: 'Burnt Out Candles', wall: C.green, aw: C.mustard, bg: '#2c3e6b', em: 'candle', roof: 2 },
  { name: 'Slow Stitch Wool', wall: C.orange, aw: C.teal, bg: '#0f5f66', em: 'wool', roof: 0 },
  { name: 'Maybe Tomorrow Post', wall: '#2f6fae', aw: C.red, bg: C.berry, em: 'letter', roof: 1 },
  { name: 'Snooze Button Books', wall: '#8e2742', aw: '#2d5fa8', bg: '#23406f', em: 'book', roof: 0 },
];
export const shopX = (i) => (i < 4 ? -31.6 + i * 7.9 : 7.9 + (i - 4) * 7.9);

function goods(k, i) { // window display
  const cols = ['#d43f4d', '#3e9a5b', '#4f97d8', '#f1c14a', '#fff', '#b56a3a'];
  for (let j = 0; j < 7; j++) {
    const x = -1.35 + j * 0.45, c = cols[(j + i) % 6], y = 0.13;
    if ((j + i) % 3 === 0) k.add(ball(0.18, 1), c, { x, y: y + 0.12, z: 0.1 });
    else if ((j + i) % 3 === 1) k.add(softBox(0.3, 0.36, 0.24, 0.06), c, { x, y: y + 0.16, z: 0.1 });
    else k.add(cyl(0.02, 0.18, 0.5, 7), c, { x, y: y + 0.24, z: 0.1 });
  }
}

export function buildShop(i, smoke, t0 = 0) {
  const k = new Kit(40 + i).begin({ t0 }), s = SHOPS[i], w = 7.1, d = 7, B = 0.35, G = 3.5, U = B + G, H = U + 2.7, front = d / 2;
  const x = shopX(i), z = HIGH - 4.2 - 1.9 - d / 2, seed = 60 + i + (i === 7 ? 20 : 0), local = [], sh = { shutterColor: s.aw, shutterTint: 0 }, wall = { color: s.wall, tint: 0 }, done = { finished: true };
  k.at({ x, z }, () => {
    stoneBase(k, w, d, B, 0.6, -0.08, 0.04); k.add(chip(w - 0.06, 0.2, d - 0.06, 0.04), C.wood, { y: B + 0.05 });
    k.next(); // pavement clutter
    k.at({ x: -3.1, y: 0.05, z: front + 1.6 }, () => { k.add(cyl(0.36, 0.28, 0.5, 9), C.wood, { y: 0.25, ...done }); for (let t = 0; t < 3; t++) k.add(cyl(0.02, 0.5 - t * 0.13, 0.6, 8), C.pine, { y: 0.7 + t * 0.36 }); k.add(ball(0.12, 0), C.gold, { y: 1.75, glow: 1 }); });
    if (i % 2) k.at({ x: 1.1, y: 0.03, z: front + 2.1, ry: 0.3 }, () => { for (const q of [-1, 1]) k.add(chip(0.7, 1, 0.07, 0.03), C.wood, { y: 0.48, z: q * 0.17, rx: -q * 0.18, ...done }); k.add(chip(0.54, 0.74, 0.05, 0.02), '#2c3a4d', { y: 0.5, z: 0.215, rx: -0.18, ...done }); for (let l = 0; l < 3; l++) k.add(chip(0.36, 0.045, 0.03, 0.01), '#fff', { y: 0.68 - l * 0.15, z: 0.24, rx: -0.18, ...done }); });
    // ground floor: the shopfront and the door are already in their wall blocks
    storey(k, w, d, B + 0.16, U - 0.12, { ...wall, at: { 0: [-1.5, 2.4], 1: [-1.5, 1.5], 2: [-1.8, 0, 1.8], 3: [-1.5, 1.5] } });
    onWall(k, 0, front, -0.95, B + 0.75, () => {
      k.add(chip(4.3, 0.7, 0.3, 0.07, true), s.bg, { y: -0.36, z: 0.14 });
      for (const q of [-1.4, 0, 1.4]) k.add(chip(1.15, 0.42, 0.1, 0.03, true), s.aw, { x: q, y: -0.36, z: 0.28 });
      k.add(chip(4, 1.75, 0.08, 0.01, true), C.glow, { y: 0.9, z: 0.065, glow: 1 });
      k.add(chip(4.4, 0.13, 0.4, 0.05, true), C.trim, { y: 0.04, z: 0.2 });
      k.at({ z: 0.14 }, () => goods(k, i));
      for (const q of [-2.08, -0.7, 0.7, 2.08]) k.add(chip(0.14, 1.85, 0.2, 0.045, true), C.trim, { x: q, y: 0.92, z: 0.1 });
      k.add(chip(4.2, 0.09, 0.16, 0.03, true), C.trim, { y: 1.3, z: 0.1 }); k.add(chip(4.3, 0.16, 0.24, 0.05, true), C.trim, { y: 1.86, z: 0.12 });
    });
    onWall(k, 0, front, 2.45, B + 0.03, () => doorUnit(k, { h: 2.2, w: 1.15, steps: B, tint: 0, color: s.aw, lamps: false }));
    onWall(k, 2, front, 0, B + 0.03, () => doorUnit(k, { steps: B, tint: 0, color: s.aw, lamps: false }));
    k.next(); k.at({ y: B + 3.05, z: front + 0.1 }, () => awning(k, w - 0.6, 0.75, 1.5, s.aw));
    k.next(); k.at({ y: U + 0.24, z: front + 0.4, rx: -0.1 }, () => sign(k, s.name, w - 0.5, 0.84, s.bg));
    floor(k, w, d, U);
    // upper floor, with the model of what they (might) sell on its middle block
    storey(k, w, d, U + 0.12, H - 0.29, { ...wall, at: { 0: [-2.2, 0, 2.2], 1: [-1.6, 1.6], 2: [-1.8, 0, 1.8], 3: [-1.6, 1.6] } });
    wins(k, 0, front, [-2.1, 2.1], H - 1.12, { ...sh, h: 1.05 }); wins(k, 2, front, [-1.8, 0, 1.8], H - 1.2, { ...sh, w: 0.72, h: 1.1 });
    for (const q of [1, 3]) wins(k, q, w / 2, [-1.6, 1.6], H - 1.2, { w: 0.72, h: 1.1, shutters: false });
    onWall(k, 0, front, 0, H - 1.14, () => { k.add(cyl(0.05, 0.05, 1.05, 6), C.iron, { rx: Math.PI / 2, y: 0.56, z: 0.52 }); k.at({ y: 0, z: 0.78, s: 0.76 }, () => EMBLEMS[s.em](k)); });
    floor(k, w, d, H - 0.17, 0.22, 0.05);
    let surf;
    if (s.roof === 0) { gable(k, w, d, H - 0.04, 2.72, wall); k.next(0.3); surf = gableRoof(k, w, d, H, 2.7, { seed, over: 0.2 }); }
    else k.at({ ry: Math.PI / 2 }, () => { gable(k, d, w, H - 0.04, 2.52, { ...wall, sides: [1, 3] }); k.next(0.3); surf = turned(gableRoof(k, d, w, H, 2.5, { seed, over: 0.36, lo: 0.2, icicles: false, lights: false })); });
    if (s.roof === 1) k.at({ y: H + 0.2, z: front - 0.75 }, () => { // wide dormer, part of the roof
      planks(k, 3, 1.6, 0, 1.1, s.wall); gablePlanks(k, 3, 1.6, 1.1, 1.2, s.wall); gableRoof(k, 3, 1.6, 1.1, 1.2, { over: 0.35, lo: 0.3, t: 0.45, seed });
      k.at({ y: 0.85, z: 0.82 }, () => windowUnit(k, 0.9, 1, sh));
    });
    if (s.roof === 2) for (const dx of [-1.8, 1.8]) k.at({ x: dx, y: H + 0.2, z: front - 0.8 }, () => {
      planks(k, 1.6, 1.6, 0, 1.2, s.wall); gablePlanks(k, 1.6, 1.6, 1.2, 0.75, s.wall); gableRoof(k, 1.6, 1.6, 1.2, 0.75, { over: 0.3, lo: 0.25, t: 0.38, seed, lights: false, icicles: false });
      k.at({ y: 0.75, z: 0.82 }, () => windowUnit(k, 0.7, 0.85, { shutters: false }));
    });
    if (s.roof) for (let b = 0; b < 12; b++) k.bulb(-3.3 + b * 0.6, H - 0.32, front + 0.72, b); // along the eaves
    chimney(k, i % 2 ? 2 : -2, -1.9, surf, H + 3.5, local);
  });
  k.paint(() => k.at({ x, z }, () => [[-0.35, 5.8], [-1.05, 5.85]].forEach(([a, b], j) => { k.next(0.1); present(k, a, b, 0.55 - j * 0.1, j ? '#2f7d57' : C.berry, j ? C.gold : '#fff', 0.02); })));
  local.forEach(([a, b, c]) => smoke?.push([x + a, b, z + c, k.done]));
  return k;
}
