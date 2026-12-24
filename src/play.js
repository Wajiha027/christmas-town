// Everything the visitor can do: zoom in on a spot, read about a building, throw people and cars about, walk, and ride with Santa.
import * as THREE from 'three';
import { SHOPS } from './shops.js';
import { HIGH } from './layout.js';
import { about } from './names.js';
import { inTown } from './roads.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), ease = (x) => x * x * x * (x * (6 * x - 15) + 10);
export function createPlay({ camera, controls, canvas, town, busy, touched }) {
  const { solid, people, cars, santa, plots } = town, v = new THREE.Vector3(), w = new THREE.Vector3(), ray = new THREE.Raycaster(), plane = new THREE.Plane(), P = people.player;
  const card = document.getElementById('card'), keys = new Set(); let mode = '', time = 0;
  const api = { get mode() { return mode; }, held: null, fly: null, zoomed: false, over: false, threw: false, looked: false, clicked: false };
  const aim = (x, y) => { ray.setFromCamera(v.set((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2, 0), camera); return ray.ray; };

  // ---- Who or what is under the pointer? ----
  function pick(x, y) {
    let best = null; const px = innerHeight / (2 * Math.tan((camera.fov * Math.PI) / 360));
    const see = (o, car, h, R) => { v.set(o.x, o.y + h, o.z); const d = v.distanceTo(camera.position); v.project(camera); if (v.z > 1) return; const e = Math.hypot(((v.x + 1) / 2) * innerWidth - x, ((1 - v.y) / 2) * innerHeight - y), lim = Math.max(7, (R * px) / d); if (e < lim && (!best || e / lim < best.e)) best = { o, car, d, e: e / lim, h }; };
    for (const o of people.shown) if (o !== P) see(o, false, 0.95, 0.85); for (const c of cars.all) see(c, true, 0.8, 1.9);
    if (!best) return null; const hit = solid.hit(aim(x, y).origin, ray.ray.direction, best.d - 1.6); return hit && hit.point.y > 0.6 ? null : best;
  }
  const trail = [];
  function lift(x, y) { // carry it on a sheet facing the camera, never below the roofs under it
    const h = api.held; if (!aim(x, y).intersectPlane(plane, w)) return; const l = Math.hypot(w.x, w.z); if (l > 125) { w.x *= 125 / l; w.z *= 125 / l; } h.x = w.x; h.z = w.z; h.y = clamp(w.y, solid.topAt(w.x, w.z) + 0.5, 90);
  }
  let down = null, looked = 0, yaw = 0, pitch = 0, dist = 5.5;
  canvas.addEventListener('pointerdown', (e) => {
    if (busy() || e.button > 0 || (e.pointerType === 'touch' && !e.isPrimary)) return; touched(); api.fly = null; down = { x: e.clientX, y: e.clientY, t: performance.now(), moved: 0, lx: e.clientX, ly: e.clientY };
    const b = mode === 'ride' ? null : pick(e.clientX, e.clientY);
    if (b) { e.stopImmediatePropagation(); hide(); canvas.setPointerCapture(e.pointerId); const set = b.car ? cars : people; set.grab(b.o); plane.setFromNormalAndCoplanarPoint(camera.getWorldDirection(new THREE.Vector3()).negate(), v.set(b.o.x, b.o.y + b.h, b.o.z)); api.held = { o: b.o, set, x: b.o.x, y: b.o.y + 0.4, z: b.o.z }; trail.length = 0; canvas.style.cursor = 'grabbing'; }
  }, true);
  canvas.addEventListener('pointermove', (e) => {
    if (busy()) return;
    if (!down) { if (e.pointerType === 'mouse' && performance.now() - looked > 90) { looked = performance.now(); const b = mode === 'ride' ? null : pick(e.clientX, e.clientY); canvas.style.cursor = b ? 'pointer' : ''; api.over = !!b; } return; }
    down.moved = Math.max(down.moved, Math.hypot(e.clientX - down.x, e.clientY - down.y));
    if (api.held) lift(e.clientX, e.clientY); else if (mode) { yaw -= (e.clientX - down.lx) * 0.005; pitch = clamp(pitch + (e.clientY - down.ly) * 0.004, -0.5, 1); looked = performance.now(); }
    down.lx = e.clientX; down.ly = e.clientY;
  });
  const release = (e) => {
    if (!down) return; const d = down, tap = d.moved < 6 && performance.now() - d.t < 450; down = null; api.over = false; if (!tap && !api.held) api.looked = true; canvas.style.cursor = '';
    if (api.held) {
      api.threw = true; const h = api.held, a = trail[0], b = trail[trail.length - 1]; api.held = null; const s = new THREE.Vector3();
      if (tap) s.set((Math.random() - 0.5) * 2, 6.5, (Math.random() - 0.5) * 2); else if (a && b && b.t - a.t > 0.015) { s.set(b.x - a.x, b.y - a.y, b.z - a.z).divideScalar(b.t - a.t).multiplyScalar(0.9); if (s.length() > 34) s.setLength(34); }
      h.set.toss(h.o, s); return;
    }
    if (e.type === 'pointerup' && tap && !busy()) { api.clicked = true; click(e.clientX, e.clientY); }
  };
  canvas.addEventListener('pointerup', release); canvas.addEventListener('pointercancel', release);
  canvas.addEventListener('wheel', (e) => { api.fly = null; touched(); if (mode) { dist = clamp(dist * (1 + Math.sign(e.deltaY) * 0.1), mode === 'walk' ? 3 : 0.6 * 5.5, 10); } }, { passive: true });

  // ---- Click: zoom to the spot; a building also shows its card ----
  let pinned = null;
  const hide = () => { pinned = null; card.classList.remove('on'); };
  function click(x, y) {
    const hit = solid.hit(aim(x, y).origin, ray.ray.direction); if (!hit) return hide();
    const say = about(hit.who, plots, SHOPS);
    if (say) { const b = hit.who, near = b.name.startsWith('cable') || b.name === 'rink fence' ? hit.point : { x: b.x, z: b.z }; let top = 0; for (let i = -3; i <= 3; i++) top = Math.max(top, solid.topAt(near.x + i, near.z), solid.topAt(near.x, near.z + i)); pinned = new THREE.Vector3(near.x, Math.min(top, 20) + 1.2, near.z); if (b.name === 'rink fence') pinned.set(15.5, 3, -0.5); card.children[0].textContent = say[0]; card.children[1].textContent = say[1]; card.classList.add('on'); } else hide();
    if (mode) return;
    const t = hit.point.clone(); t.x = clamp(t.x, -88, 88); t.z = clamp(t.z, -100, 90); t.y = clamp(t.y, 0, 12); if (say) t.y = clamp(pinned.y * 0.5, 1, 10);
    const off = camera.position.clone().sub(controls.target), D = clamp(off.length() * 0.42, say ? 30 : 22, 80), p = t.clone().addScaledVector(off.normalize(), D); p.y = Math.max(p.y, 7, solid.topAt(p.x, p.z) + 5);
    api.goTo(p, t); api.zoomed = true;
  }
  api.goTo = (p, t, T = 1.5) => { api.fly = { p, t, fp: camera.position.clone(), ft: controls.target.clone(), u: 0, T }; };

  // ---- Walking and riding ----
  const CODES = { ArrowUp: 'f', KeyW: 'f', ArrowDown: 'b', KeyS: 'b', ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ShiftLeft: 'run', ShiftRight: 'run' };
  addEventListener('keydown', (e) => { const k = CODES[e.code]; if (!k || mode !== 'walk' || e.ctrlKey || e.metaKey || e.altKey) return; keys.add(k); e.preventDefault(); });
  addEventListener('keyup', (e) => { const k = CODES[e.code]; if (k) keys.delete(k); }); addEventListener('blur', () => keys.clear());
  const eye = new THREE.Vector3(), spot = new THREE.Vector3(); let blend = 0, room = 5.5;
  api.enter = (m) => { mode = m; keys.clear(); hide(); api.fly = null; controls.enabled = false; blend = 0; eye.copy(camera.position); spot.copy(controls.target); pitch = 0; dist = room = 5.5; looked = 0;
    P.on = m === 'walk'; if (P.on) { P.v = 0; let at = [9, HIGH + 5.2]; for (let i = 0; i < 40 && !solid.open(...at); i++) at = [9 + (i % 8) * 0.8, HIGH + 5 + (i / 8) * 0.5]; P.x = at[0]; P.z = at[1]; P.ry = yaw = -2.35; } else yaw = 0; };
  api.leave = () => { mode = ''; P.on = false; keys.clear(); hide(); };
  const blocked = (x, z) => !solid.open(x, z) || !inTown(x, z, 1) || cars.all.some((c) => { const dx = x - c.x, dz = z - c.z; return c.y < 1 && Math.abs(dx * Math.sin(c.ry) + dz * Math.cos(c.ry)) < 2.45 && Math.abs(dx * Math.cos(c.ry) - dz * Math.sin(c.ry)) < 1.2; });
  function walk(dt, goal, face) {
    const f = keys.has('f') - keys.has('b'), s = keys.has('r') - keys.has('l'), on = f || s, top = keys.has('run') ? 5.6 : 2.3;
    if (on) { const to = yaw + Math.atan2(-s, f), d = wrap(to - P.ry); P.ry = wrap(P.ry + clamp(d * 7, -5.5, 5.5) * dt); } // turning always goes with walking, so corners are curves
    P.v += clamp((on ? top : 0) - P.v, -14 * dt, 9 * dt); if (P.v < 0.02) P.v = 0;
    const nx = P.x + Math.sin(P.ry) * P.v * dt, nz = P.z + Math.cos(P.ry) * P.v * dt, stuck = blocked(P.x, P.z), ox = P.x, oz = P.z;
    if (stuck || !blocked(nx, nz)) { P.x = nx; P.z = nz; } else if (!blocked(nx, P.z)) P.x = nx; else if (!blocked(P.x, nz)) P.z = nz;
    if (stuck && !solid.open(P.x, P.z)) for (let r = 0.3; r < 8; r += 0.3) { let ok = false; for (let a = 0; a < 6.28 && !ok; a += 0.4) if (!blocked(ox + Math.cos(a) * r, oz + Math.sin(a) * r)) { P.x = ox + Math.cos(a) * Math.min(r, 4 * dt); P.z = oz + Math.sin(a) * Math.min(r, 4 * dt); ok = true; } if (ok) break; }
    const went = Math.hypot(P.x - ox, P.z - oz) / Math.max(dt, 1e-4); if (went < P.v * 0.4) P.v = Math.max(went, P.v - 20 * dt);
    if (P.v > 0.5 && !down && performance.now() - looked > 1200) yaw = wrap(yaw + wrap(P.ry - yaw) * Math.min(1, dt * 1.3));
    const a = 0.2 + pitch * 0.9, cy = Math.sin(a), ch = Math.cos(a); face.set(P.x, 1.75, P.z); let free = dist;
    for (let d = 0.6; d <= dist; d += 0.25) { const x = P.x - Math.sin(yaw) * ch * d, z = P.z - Math.cos(yaw) * ch * d; if (solid.topAt(x, z) > 1.75 + cy * d - 0.25 && solid.topAt(x, z) > 1.2) { free = Math.max(1.1, d - 0.5); break; } }
    room += clamp(free - room, -30 * dt, 3 * dt); goal.set(P.x - Math.sin(yaw) * ch * room, Math.max(0.5, 1.75 + cy * room), P.z - Math.cos(yaw) * ch * room);
  }
  function ride(dt, goal, face) {
    const S = santa.sled, q = santa.st.size / 2, a = S.rotation.y + yaw, D = (dist / 5.5) * (13 + 15 * q), up = 0.36 + pitch * 0.8; if (!down && performance.now() - looked > 4000) { yaw *= 1 - Math.min(1, dt); pitch *= 1 - Math.min(1, dt); }
    face.copy(S.position); face.y += 1.6 * q; face.x += Math.sin(S.rotation.y) * 5 * q; face.z += Math.cos(S.rotation.y) * 5 * q;
    goal.set(S.position.x - Math.sin(a) * Math.cos(up) * D, S.position.y + 1.5 + Math.sin(up) * D, S.position.z - Math.cos(a) * Math.cos(up) * D); goal.y = Math.max(goal.y, Math.min(solid.topAt(goal.x, goal.z), 40) + 1.6);
  }
  const goal = new THREE.Vector3(), face = new THREE.Vector3();
  api.step = (dt) => { // moves the camera; returns true when it did
    time += dt;
    if (api.held) { const h = api.held; h.set.hold(h.o, h.x, h.y, h.z, time); trail.push({ x: h.x, y: h.y, z: h.z, t: performance.now() / 1000 }); while (trail.length > 2 && trail[trail.length - 1].t - trail[0].t > 0.11) trail.shift(); }
    if (mode) {
      (mode === 'walk' ? walk : ride)(dt, goal, face); blend = Math.min(1, blend + dt / 2.2); const e = ease(blend), k = blend < 1 ? 1 : 1 - Math.exp(-dt * (mode === 'walk' ? 14 : 5));
      if (blend < 1) { camera.position.lerpVectors(eye, goal, e); camera.position.y += Math.sin(e * Math.PI) * Math.min(14, eye.distanceTo(goal) * 0.08); controls.target.lerpVectors(spot, face, e); } else { camera.position.lerp(goal, k); controls.target.lerp(face, Math.min(1, k * 1.6)); }
      camera.lookAt(controls.target); const near = mode === 'walk' && blend > 0.6 ? 0.45 : blend > 0.6 ? 1.5 : 5; if (camera.near !== near) { camera.near = near; camera.updateProjectionMatrix(); } return true;
    }
    if (camera.near !== 5) { camera.near = 5; camera.updateProjectionMatrix(); }
    if (api.fly) { const f = api.fly; f.u = Math.min(1, f.u + dt / f.T); const e = ease(f.u); camera.position.lerpVectors(f.fp, f.p, e); controls.target.lerpVectors(f.ft, f.t, e); camera.lookAt(controls.target); if (f.u >= 1) { api.fly = null; f.done?.(); } return true; }
    return false;
  };
  api.pin = () => { // keep the card over its building
    if (!pinned) return; v.copy(pinned).project(camera); const W = card.offsetWidth, H = card.offsetHeight, x = ((v.x + 1) / 2) * innerWidth, y = ((1 - v.y) / 2) * innerHeight; card.style.visibility = v.z > 1 ? 'hidden' : ''; card.style.transform = `translate(${Math.round(clamp(x - W / 2, 16, innerWidth - W - 16))}px, ${Math.round(clamp(y - H - 14, 16, innerHeight - H - 130))}px)`;
  };
  api.hide = hide; api.pick = pick; api.click = click; api.keys = keys;
  return api;
}
