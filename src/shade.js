// Soft shadows for everything that moves about, and one way of flying through the air.
import * as THREE from 'three';
import { mtx } from './kit.js';
export function blobs(max) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 64; const g = cv.getContext('2d'), q = g.createRadialGradient(32, 32, 2, 32, 32, 32);
  q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(0.55, 'rgba(255,255,255,.55)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64);
  const geo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), mesh = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), color: '#33476b', transparent: true, opacity: 0.5, depthWrite: false }), max);
  mesh.frustumCulled = false; mesh.renderOrder = -1; mesh.count = 0; let n = 0;
  return { mesh, begin() { n = 0; }, add(x, y, z, ry, sx, sz) { if (n < max) mesh.setMatrixAt(n++, mtx({ x, y, z, ry, sx, sz, sy: 1 })); }, end() { mesh.count = n; mesh.visible = n > 0; mesh.instanceMatrix.needsUpdate = true; } };
}
// One step of a thrown thing (o: x y z vx vy vz). Returns 'ground', 'roof' or ''. It never leaves the valley and never ends inside a house.
export function fly(o, dt, solid, inTown) {
  o.vy -= 15 * dt;
  if (o.sail > 0) { o.sail -= dt; o.x += o.vx * dt; o.z += o.vz * dt; o.y = Math.max(0, o.y + o.vy * dt); if (o.sail > 0) return ''; o.x = o.tx; o.z = o.tz; o.y = 0; o.vy = -2; o.vx = o.vz = 0; return 'ground'; }
  const nx = o.x + o.vx * dt, nz = o.z + o.vz * dt; let here = solid.topAt(nx, nz);
  if (!inTown(nx, nz, 5)) { const l = Math.hypot(nx, nz) || 1, v = Math.max(3, Math.hypot(o.vx, o.vz) * 0.4); if (o.vx * nx + o.vz * nz > 0) { o.vx = (-nx / l) * v; o.vz = (-nz / l) * v; } o.x += o.vx * dt; o.z += o.vz * dt; here = solid.topAt(o.x, o.z); }
  else if (here > o.y + 0.9) { o.vx *= -0.4; o.vz *= -0.4; here = solid.topAt(o.x, o.z); } // into a wall
  else { o.x = nx; o.z = nz; }
  o.y += o.vy * dt;
  if (o.y > here || o.vy > 0) return '';
  o.y = here; if (here < 0.45 && solid.free(o.x, o.z)) return 'ground';
  // on a roof or a tree: hop off towards the nearest free spot
  let best = null; for (let r = 1; r < 16 && !best; r += 0.75) for (let a = 0; a < 6.28; a += 0.4) { const x = o.x + Math.cos(a) * r, z = o.z + Math.sin(a) * r; if (solid.free(x, z)) { best = [x, z]; break; } }
  o.vy = 4.4; if (best) { [o.tx, o.tz] = best; o.sail = (o.vy + Math.sqrt(o.vy * o.vy + 30 * here)) / 15; o.vx = (o.tx - o.x) / o.sail; o.vz = (o.tz - o.z) / o.sail; } return 'roof';
}
