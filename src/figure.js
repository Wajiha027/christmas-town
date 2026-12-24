// The human figure: one shared model with every hair, hat and coat on it. Each person shows only the pieces they wear,
// in their own colours, and the vertex shader swings the arms and legs.
import * as THREE from 'three';
import { chip, softBox, orb, ball, ring, loft, deform, cyl, mtx, lod, rng, tube, C, PAINT } from './kit.js';

export const SLOT = { fixed: 0, skin: 1, hair: 2, coat: 3, scarf: 4, hat: 5, legs: 6, boots: 7 };
// Joints: 1/2 left thigh and shin, 3/4 right, 5/6 left upper arm and forearm, 7/8 right, 9 head.
// Pieces: 0 always; 1-6 hair; 11-16 hat; 21-23 coat; 31 beard; 32 glasses; 33 scarf; 34 skates.
export const HAIR = ['', 'short', 'bob', 'long', 'bun', 'curls', 'tail'], HATS = ['', 'beanie', 'brim', 'cap', 'muffs', 'fur', 'santa'];

export function figureGeo(only = null) { // only: a set of pieces, for the checker
  const P = [], Nn = [], Cc = [], A = [], I = [], Q = [], v = new THREE.Vector3(), low = lod.low; let part = 0;
  const add = (g, slot, joint, piece, o = {}, color = '#fff') => {
    if (!g || (only && piece && !only.has(piece))) return; part++;
    const M = mtx(o), N = new THREE.Matrix3().getNormalMatrix(M), base = P.length / 3, col = new THREE.Color(color), p = g.attributes.position, n = g.attributes.normal, ix = g.index;
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(M); P.push(v.x, v.y, v.z); v.fromBufferAttribute(n, i).applyMatrix3(N).normalize(); Nn.push(v.x, v.y, v.z); Cc.push(col.r, col.g, col.b); A.push(slot, joint, piece); Q.push(part); }
    const m = ix ? ix.count : p.count; for (let i = 0; i < m; i++) I.push(base + (ix ? ix.getX(i) : i));
  };
  // stack of ovals: [height, half width, half depth, forward shift]
  const seg = low ? 6 : 12, oval = (rows) => loft(rows.map(([y, a, b, f = 0]) => Array.from({ length: seg }, (_, i) => { const t = (i / seg) * Math.PI * 2; return [Math.sin(t) * a, y, Math.cos(t) * b + f]; })));
  const limb = (rows, x, ph = 0) => { const n = low ? 5 : 8; return loft(rows.map(([y, r, f = 0]) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2 + ph; return [x + Math.sin(t) * r, y, Math.cos(t) * r + f]; }))); };
  // legs and boots
  for (const [s, j] of [[-1, 1], [1, 3]]) {
    add(limb([[0.95, 0.06], [0.9, 0.092], [0.72, 0.082], [0.55, 0.066], [0.47, 0.062], [0.42, 0.03]], s * 0.098), SLOT.legs, j, 0);
    add(limb([[0.52, 0.03], [0.48, 0.06], [0.36, 0.062, -0.01], [0.18, 0.05], [0.14, 0.05]], s * 0.098, 0.37), SLOT.legs, j + 1, 0);
    add(limb([[0.275, 0.064, -0.004], [0.26, 0.068, -0.004], [0.1, 0.055], [0.03, 0.058]], s * 0.098), SLOT.boots, j + 1, 0);
    add(softBox(0.105, 0.085, 0.27, 0.04, { k: 1 }), SLOT.boots, j + 1, 0, { x: s * 0.1, y: 0.047, z: 0.055 });
  }
  for (const [s, j] of [[-1, 2], [1, 4]]) add(chip(0.012, 0.035, 0.27, 0.004), SLOT.fixed, j, 34, { x: s * 0.1, y: -0.013, z: 0.055 }, '#e4ecf6'); // skates
  // coats: jacket, long coat, fitted coat with a skirt below
  const chest = [[1.485, 0.055, 0.055], [1.455, 0.1, 0.07], [1.425, 0.175, 0.092], [1.37, 0.205, 0.112], [1.25, 0.198, 0.128, 0.006], [1.08, 0.168, 0.118]];
  add(oval([...chest, [0.96, 0.186, 0.13], [0.85, 0.196, 0.142], [0.83, 0.17, 0.12]]), SLOT.coat, 0, 21);
  add(oval([...chest, [0.96, 0.188, 0.135], [0.75, 0.218, 0.168], [0.52, 0.25, 0.205], [0.5, 0.22, 0.175]]), SLOT.coat, 0, 22);
  add(oval([[1.485, 0.05, 0.05], [1.455, 0.09, 0.065], [1.42, 0.158, 0.088], [1.36, 0.182, 0.108], [1.25, 0.176, 0.136, 0.012], [1.08, 0.138, 0.102], [0.95, 0.18, 0.132], [0.9, 0.16, 0.12]]), SLOT.coat, 0, 23);
  add(oval([[0.99, 0.15, 0.112], [0.92, 0.193, 0.146], [0.7, 0.25, 0.215], [0.56, 0.285, 0.25], [0.545, 0.25, 0.22]]), SLOT.legs, 0, 23);
  if (!low) { // front edge, buttons, collar, belt
    for (const [y, z] of [[1.3, 0.135], [1.17, 0.13], [1.04, 0.13]]) for (const c of [21, 22]) add(ball(0.013, 0), SLOT.fixed, 0, c, { x: 0.022, y, z }, C.gold);
    add(chip(0.012, 0.42, 0.012, 0.004), SLOT.scarf, 0, 21, { x: -0.012, y: 1.15, z: 0.128 }); add(chip(0.012, 0.42, 0.012, 0.004), SLOT.scarf, 0, 22, { x: -0.012, y: 1.15, z: 0.128 });
    add(oval([[1.075, 0.142, 0.106], [1.07, 0.149, 0.113], [1.035, 0.153, 0.116], [1.03, 0.146, 0.11]]), SLOT.boots, 0, 23);
    for (const c of [21, 22]) for (const s of [-1, 1]) add(chip(0.085, 0.022, 0.018, 0.006), SLOT.scarf, 0, c, { x: s * 0.115, y: 0.985, z: 0.112, ry: s * 0.6 });
  }
  // arms: sleeve, cuff, mitten
  for (const [s, j] of [[-1, 5], [1, 7]]) {
    add(limb([[1.428, 0.012], [1.42, 0.034], [1.395, 0.05], [1.34, 0.058], [1.2, 0.052], [1.1, 0.048], [1.06, 0.03]], s * 0.196, 0.3), SLOT.coat, j, 0);
    add(limb([[1.145, 0.025], [1.11, 0.05], [1, 0.05], [0.89, 0.044], [0.885, 0.03]], s * 0.196, 0.62), SLOT.coat, j + 1, 0);
    if (!low) add(limb([[0.915, 0.04], [0.91, 0.052], [0.88, 0.052], [0.875, 0.04]], s * 0.196), SLOT.scarf, j + 1, 0);
    add(softBox(0.062, 0.12, 0.085, 0.03, { k: 1 }), SLOT.scarf, j + 1, 0, { x: s * 0.196, y: 0.825 }); if (!low) add(softBox(0.028, 0.06, 0.03, 0.013, { k: 1 }), SLOT.scarf, j + 1, 0, { x: s * 0.172, y: 0.845, z: 0.045, rx: -0.4 });
  }
  // neck and head
  add(limb([[1.56, 0.046, 0.01], [1.44, 0.05]], 0), SLOT.skin, 0, 0);
  const skull = (g) => deform(g, (q) => { const y = q.y; q.x *= 0.081 * (y < 0 ? 1 + y * 0.3 : 1); q.z = q.z * 0.099 * (y < -0.3 ? 1 + (y + 0.3) * 0.22 : 1) + (y < -0.2 ? 0.012 * -y : 0); q.y = y * 0.123; });
  const H = 1.632; add(skull(orb(1, low ? 12 : 16, low ? 10 : 14)), SLOT.skin, 9, 0, { y: H });
  if (low) for (const s of [-1, 1]) add(ball(0.013, 0), SLOT.fixed, 9, 0, { x: s * 0.032, y: H + 0.012, z: 0.094 }, '#232030');
  else {
    for (const s of [-1, 1]) {
      add(orb(1, 8, 6), SLOT.fixed, 9, 0, { x: s * 0.032, y: H + 0.012, z: 0.086, sx: 0.0145, sy: 0.0095, sz: 0.008 }, '#fdfdfd'); add(orb(1, 8, 6), SLOT.fixed, 9, 0, { x: s * 0.031, y: H + 0.012, z: 0.0915, sx: 0.0068, sy: 0.0075, sz: 0.0042 }, '#2e2420');
      add(chip(0.031, 0.006, 0.008, 0.002), SLOT.hair, 9, 0, { x: s * 0.033, y: H + 0.036, z: 0.0905, rz: -s * 0.12, ry: s * 0.3 });
      add(orb(1, 7, 6), SLOT.skin, 9, 0, { x: s * 0.081, y: H + 0.002, z: -0.004, sx: 0.011, sy: 0.025, sz: 0.016 });
      add(orb(1, 7, 5), SLOT.fixed, 9, 0, { x: s * 0.045, y: H - 0.024, z: 0.0745, sx: 0.016, sy: 0.011, sz: 0.008 }, '#dd8a76');
    }
    add(deform(cyl(0.006, 0.0145, 0.042, 7), (q) => { if (q.y < 0) q.z += 0.009; }), SLOT.skin, 9, 0, { y: H - 0.008, z: 0.098, rx: -0.12 });
    add(tube([[-0.024, 0.005, -0.004], [-0.012, -0.002, 0.002], [0, -0.0045, 0.004], [0.012, -0.002, 0.002], [0.024, 0.005, -0.004]], 0.0042, 8, 4), SLOT.fixed, 9, 0, { y: H - 0.05, z: 0.0905 }, '#a8433f');
  }
  // hair: a cap that stays off the face, then what hangs below it
  const cap = (s, drop) => deform(orb(1, low ? 10 : 16, low ? 7 : 12), (q) => { const face = q.z > 0.15 && q.y < 0.5, low2 = q.y < -drop; q.x *= 0.081 * s; q.z = q.z * 0.099 * s; q.y *= 0.123 * s; if (face) { q.z = Math.min(q.z, 0.035); q.x *= 0.96; } if (low2) { q.x *= 0.72; q.z *= 0.72; q.y = Math.max(q.y, -drop * 0.123 - 0.012); } });
  add(cap(1.09, 0.25), SLOT.hair, 9, 1, { y: H + 0.004 });
  add(cap(1.15, 0.85), SLOT.hair, 9, 2, { y: H + 0.002, z: -0.004 });
  add(cap(1.12, 0.6), SLOT.hair, 9, 3, { y: H + 0.004 }); add(softBox(0.158, 0.27, 0.05, 0.024, { k: 1, ny: 2 }), SLOT.hair, 9, 3, { y: H - 0.12, z: -0.086 });
  add(cap(1.09, 0.4), SLOT.hair, 9, 4, { y: H + 0.004 }); add(ball(0.046, 1), SLOT.hair, 9, 4, { y: H + 0.07, z: -0.118 });
  for (let i = 0; i < (low ? 6 : 15); i++) { const a = (i / (low ? 6 : 15)) * 6.283 * 2.6, u = i / (low ? 6 : 15), y = 0.115 - u * 0.15, r = Math.sqrt(Math.max(0.1, 1 - (y / 0.13) ** 2)) * 0.09; let z = Math.cos(a) * r - 0.018; if (y < 0.06 && z > 0.03) z = -z; add(ball(0.043, low ? 0 : 1), SLOT.hair, 9, 5, { x: Math.sin(a) * r * 0.95, y: H + y, z }); }
  add(cap(1.09, 0.3), SLOT.hair, 9, 6, { y: H + 0.004 }); add(limb([[H + 0.03, 0.022, -0.115], [H - 0.02, 0.034, -0.14], [H - 0.13, 0.026, -0.14], [H - 0.2, 0.006, -0.125]], 0), SLOT.hair, 9, 6);
  add(deform(orb(1, 12, 8), (q) => { const y = q.y; q.x *= 0.079; q.z = q.z * 0.05 + 0.056; q.y = y * 0.058 - 0.082; }), SLOT.hair, 9, 31, { y: H });
  if (!low) { for (const s of [-1, 1]) add(ring(0.021, 0.003, 4, 12), SLOT.fixed, 9, 32, { x: s * 0.033, y: H + 0.011, z: 0.103 }, '#2b2f3c'); add(chip(0.022, 0.005, 0.005, 0.001), SLOT.fixed, 9, 32, { y: H + 0.014, z: 0.106 }, '#2b2f3c'); }
  // hats
  const h = (rows, piece, slot = SLOT.hat) => add(oval(rows.map(([y, r, f = 0, k = 1.14]) => [H + y, r, r * k, f])), slot, 9, piece);
  h([[0.158, 0.004], [0.152, 0.04], [0.125, 0.076], [0.075, 0.097], [0.05, 0.099]], 11); h([[0.075, 0.1], [0.07, 0.107], [0.032, 0.107], [0.027, 0.098]], 11, SLOT.scarf); add(ball(0.034, 1), SLOT.scarf, 9, 11, { y: H + 0.172 });
  h([[0.145, 0.003], [0.15, 0.05], [0.14, 0.074], [0.06, 0.096], [0.052, 0.155], [0.046, 0.157], [0.044, 0.09]], 12); h([[0.088, 0.09], [0.086, 0.0965], [0.063, 0.1], [0.06, 0.092]], 12, SLOT.scarf);
  h([[0.13, 0.003, -0.01], [0.126, 0.07, -0.006], [0.1, 0.106, 0.002], [0.072, 0.1], [0.055, 0.094]], 13); add(softBox(0.135, 0.014, 0.075, 0.006, { k: 1 }), SLOT.hat, 9, 13, { y: H + 0.058, z: 0.118, rx: 0.2 });
  add(ring(0.103, 0.009, low ? 3 : 5, 14, Math.PI), SLOT.hat, 9, 14, { y: H + 0.022 }); for (const s of [-1, 1]) add(ball(0.036, 1), SLOT.scarf, 9, 14, { x: s * 0.096, y: H + 0.004, sx: 0.65 });
  h([[0.15, 0.003], [0.146, 0.055], [0.12, 0.085], [0.06, 0.1]], 15); h([[0.1, 0.098], [0.095, 0.116], [0.045, 0.119], [0.035, 0.1]], 15, SLOT.scarf); for (const s of [-1, 1]) add(softBox(0.034, 0.115, 0.08, 0.015, { k: 1 }), SLOT.scarf, 9, 15, { x: s * 0.099, y: H - 0.008, z: -0.012 });
  h([[0.3, 0.005, -0.11], [0.25, 0.034, -0.075], [0.16, 0.074, -0.025], [0.085, 0.096], [0.05, 0.098]], 16); h([[0.085, 0.099], [0.08, 0.111], [0.038, 0.111], [0.033, 0.098]], 16, SLOT.fixed); add(ball(0.03, 1), SLOT.fixed, 9, 16, { y: H + 0.305, z: -0.125 });
  // scarf
  add(ring(0.071, 0.034, low ? 4 : 7, low ? 7 : 14), SLOT.scarf, 0, 33, { y: 1.488, z: 0.006, rx: Math.PI / 2 - 0.12 }); add(softBox(0.068, 0.27, 0.028, 0.012, { k: 1 }), SLOT.scarf, 0, 33, { x: 0.05, y: 1.335, z: 0.137, rx: -0.07, rz: 0.08 }); if (!low) add(softBox(0.062, 0.17, 0.026, 0.011, { k: 1 }), SLOT.scarf, 0, 33, { x: -0.022, y: 1.385, z: 0.143, rx: -0.12, rz: -0.12 });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Nn, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(Cc, 3)); g.setAttribute('aPart', new THREE.Float32BufferAttribute(A, 3)); g.setIndex(I); g.userData.part = Q;
  return g;
}

const POSE = `
  attribute vec3 aPart; attribute vec4 iWearA, iWearB, iPose;
  vec3 unpackC(float f) { return vec3(floor(f / 65536.), floor(mod(f, 65536.) / 256.), mod(f, 256.)) / 255.; }
  void turnX(inout vec3 p, inout vec3 n, float y, float a) { float s = sin(a), c = cos(a); p.y -= y; p = vec3(p.x, p.y * c - p.z * s, p.y * s + p.z * c); p.y += y; n = vec3(n.x, n.y * c - n.z * s, n.y * s + n.z * c); }
  void turnZ(inout vec3 p, inout vec3 n, float x, float y, float a) { float s = sin(a), c = cos(a); p.xy -= vec2(x, y); p.xy = vec2(p.x * c - p.y * s, p.x * s + p.y * c); p.xy += vec2(x, y); n.xy = vec2(n.x * c - n.y * s, n.x * s + n.y * c); }
  vec3 bodyP;`;
const MOVE = `
  { vec3 p = position; float j = aPart.y, ph = iPose.x, st = iPose.y, sd = (j < 2.5 || (j > 4.5 && j < 6.5)) ? 1. : -1., wave = sin(ph) * sd, lift = max(0., cos(ph) * sd);
    float legs = min(st, 1.7);
    if (j > .5 && j < 4.5) {
      if (j == 2. || j == 4.) turnX(p, objectNormal, .47, legs * (.12 + 1.05 * lift));
      turnX(p, objectNormal, .9, -.53 * legs * wave - legs * .06);
    } else if (j > 4.5 && j < 8.5) {
      if (j == 6. || j == 8.) turnX(p, objectNormal, 1.1, -.22 - iPose.w - .3 * legs * max(0., -wave));
      turnX(p, objectNormal, 1.385, .5 * legs * wave - iPose.w * .15);
      turnZ(p, objectNormal, -sd * .185, 1.385, -sd * (.1 + iPose.z));
    } else if (j > 8.5) {
      #ifdef USE_INSTANCING
        float big = 1. + .42 * (1. - smoothstep(.62, .95, length(instanceMatrix[1].xyz))); p = (p - vec3(0., 1.5, 0.)) * big + vec3(0., 1.5, 0.);
      #endif
    }
    if (j > 4.5 || j < .5) turnX(p, objectNormal, .95, legs * .045 + iPose.w * .06);
    float w2 = iWearB.w, piece = aPart.z; bool on = piece < .5;
    if (piece > .5 && piece < 9.5) on = mod(w2, 8.) == piece;
    else if (piece > 9.5 && piece < 19.5) on = mod(floor(w2 / 8.), 8.) == piece - 10.;
    else if (piece > 19.5 && piece < 29.5) on = mod(floor(w2 / 64.), 4.) == piece - 20.;
    else if (piece > 30.5) on = mod(floor(w2 / 256. / (piece < 31.5 ? 1. : piece < 32.5 ? 2. : piece < 33.5 ? 4. : 8.)), 2.) > .5;
    p.y -= .9 * (1. - cos(.53 * legs * sin(ph)));
    bodyP = on ? p : vec3(0., 1.2, 0.); }`;
export const figureMat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
figureMat.onBeforeCompile = (sh) => {
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>' + POSE).replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>' + MOVE)
    .replace('#include <begin_vertex>', 'vec3 transformed = bodyP;')
    .replace('#include <color_vertex>', `#include <color_vertex>
      { float s = aPart.x; float f = s < .5 ? -1. : s < 1.5 ? iWearA.x : s < 2.5 ? iWearA.y : s < 3.5 ? iWearA.z : s < 4.5 ? iWearA.w : s < 5.5 ? iWearB.x : s < 6.5 ? iWearB.y : iWearB.z;
        if (f >= 0.) { vec3 c = unpackC(f); vColor.rgb *= pow(c, vec3(2.2)); } }`);
};

// ---- Wardrobe: nobody gets the same outfit twice ----
const SKIN = ['#f0c6a4', '#e8b48f', '#d79a70', '#b97a50', '#8d5a3b', '#6a422c'], HAIRC = ['#2a201d', '#4b3022', '#7a4a2a', '#b27a3c', '#d9b36a', '#a44a26', '#8f949e', '#e6e8ee'];
const COATS = [...PAINT, '#7a4fa0', '#24406e', '#5d6b7f', '#c9a06a', '#7b2334', '#e3e8f1', '#38785f', '#cf7f9a'], TROUSERS = ['#2b3348', '#3b3f4c', '#4a3a33', '#2f4a63', '#5a5f6d', '#3c4a3a'], BOOTS = ['#3a2a22', '#23262f', '#6b4630', '#7d3030'];
const pack = (c) => { const h = c instanceof THREE.Color ? c.getHex() : parseInt(c.slice(1), 16); return h; };
const worn = new Set();
export function outfit(r) {
  const pick = (a) => a[(r() * a.length) | 0];
  for (;;) {
    const coat = pick(COATS); let hat = pick(COATS), scarf = pick(COATS); if (hat === coat) hat = pick(COATS); while (scarf === coat) scarf = pick(COATS);
    const hair = 1 + ((r() * 6) | 0), beard = (hair === 1 || hair === 5) && r() < 0.4 ? 1 : 0, cut = !beard && hair > 1 && r() < 0.5 ? 3 : r() < 0.5 ? 1 : 2, hats = r() < 0.16 ? 0 : 1 + ((r() * 6) | 0);
    const cover = hats === 6 ? '#b01f33' : hat, code = hair + 8 * (hair === 5 && hats !== 0 && hats !== 4 ? 0 : hair === 4 && hats === 6 ? 1 : hats) + 64 * cut + 256 * (beard + 2 * (r() < 0.18 ? 1 : 0) + 4 * (r() < 0.78 ? 1 : 0));
    const legs = cut === 3 ? pick([...TROUSERS, '#7b2334', '#24406e', '#38785f']) : pick(TROUSERS), a = [pack(pick(SKIN)), pack(pick(HAIRC)), pack(coat), pack(scarf)], b = [pack(cover), pack(legs), pack(pick(BOOTS)), code], key = [...a, ...b].join();
    if (worn.has(key)) continue; worn.add(key);
    return { a, b, tall: 0.96 + r() * 0.13, wide: (cut === 3 ? 0.95 : 1) + r() * 0.12 };
  }
}
export const piecesOf = (code) => new Set([code % 8, 10 + (Math.floor(code / 8) % 8), 20 + (Math.floor(code / 64) % 4), ...[31, 32, 33, 34].filter((_, i) => Math.floor(code / 256 / (1 << i)) % 2)]);

// Draws any number of people: full figures nearby, light ones further off.
export function troupe(max) {
  const light = (fn) => { lod.low = true; try { return fn(); } finally { lod.low = false; } };
  const make = (g) => { const m = new THREE.InstancedMesh(g, figureMat, max); for (const n of ['iWearA', 'iWearB', 'iPose']) g.setAttribute(n, new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4)); m.frustumCulled = false; m.count = 0; m.castShadow = false; m.receiveShadow = true; return m; };
  const hi = make(figureGeo()), lo = make(light(figureGeo)), group = new THREE.Group(); group.add(hi, lo);
  return { group, hi, lo, draw(list, cam) { // list: people with M (matrix), look (outfit), pose [4]
    const n = [0, 0], out = [hi, lo];
    for (const o of list) {
      const e = o.M.elements, d = (e[12] - cam.x) ** 2 + (e[13] - cam.y) ** 2 + (e[14] - cam.z) ** 2, q = d < 38 * 38 ? 0 : 1, m = out[q], k = n[q]++, a = m.geometry.attributes;
      m.instanceMatrix.array.set(e, k * 16); a.iWearA.array.set(o.look.a, k * 4); a.iWearB.array.set(o.look.b, k * 4); a.iPose.array.set(o.pose, k * 4);
    }
    out.forEach((m, q) => { m.count = n[q]; m.visible = n[q] > 0; if (n[q]) { m.instanceMatrix.needsUpdate = true; for (const x of ['iWearA', 'iWearB', 'iPose']) m.geometry.attributes[x].needsUpdate = true; } });
  } };
}
