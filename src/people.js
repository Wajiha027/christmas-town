// Everybody who lives here. They come out of their doors, stroll round the block on the pavement, stand about in the square,
// doze in deckchairs and skate. Anyone can be picked up and thrown; they get up and go back to what they were doing.
import * as THREE from 'three';
import { mtx, rng } from './kit.js';
import { WHEN } from './opening.js';
import { PLAZA, streetDistance } from './layout.js';
import { PAVEMENTS, Way, inTown } from './roads.js';
import { RINK, STALL_ANGLES, CAROUSEL, polar } from './landmarks.js';
import { HIGH } from './layout.js';
import { troupe, outfit } from './figure.js';
import { fly } from './shade.js';

const TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = (u) => u * u * (3 - 2 * u);
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const oval = (a, b, x, z) => new Way(Array.from({ length: 90 }, (_, i) => [x + Math.cos((i / 90) * TAU) * a, z + Math.sin((i / 90) * TAU) * b]), true);
const GATE = [RINK.x + 1.65, RINK.z - RINK.b - 2.2];
const UP = new THREE.Vector3(0, 1, 0);

// Places to stand about: at the stalls, round the tree, in chatting pairs, looking in shop windows.
export function standing(solid) {
  const r = rng(77), out = [], ok = (x, z) => [[0, 0], [0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5]].every(([a, b]) => solid.open(x + a, z + b)) && Math.abs(Math.hypot(x - PLAZA.x, z - PLAZA.z) - 9.2) > 1.25 && out.every((o) => Math.hypot(o.x - x, o.z - z) > 0.85) && PAVEMENTS.every((w) => w.nearest(x, z).d > 1.15) && streetDistance(x, z) > 0.4;
  const put = (x, z, tx, tz) => ok(x, z) && out.push({ x, z, ry: Math.atan2(tx - x, tz - z) });
  STALL_ANGLES.forEach((a, i) => { for (const u of i % 2 ? [-0.6, 0.6] : [0.2]) { const p = polar(a, 22.3 - (i % 3) * 0.3), q = polar(a, 25.4); put(p.x - Math.sin(a) * u, p.z + Math.cos(a) * u, q.x, q.z); } });
  for (let i = 0; i < 400 && out.length < 46; i++) {
    const p = polar(r() * TAU, i % 4 ? 12.4 + r() * 13 : 11 + r() * 3), look = i % 4 ? [PLAZA, RINK, CAROUSEL][(r() * 3) | 0] : PLAZA, pair = i % 4 && r() < 0.6, a = r() * TAU, q = { x: p.x + Math.cos(a) * 1.05, z: p.z + Math.sin(a) * 1.05 };
    if (pair) { if (ok(p.x, p.z) && ok(q.x, q.z)) { put(p.x, p.z, q.x, q.z); put(q.x, q.z, p.x, p.z); } } else put(p.x, p.z, look.x, look.z);
  }
  const n = out.length; for (let i = 0; i < 300 && out.length < n + 13; i++) { const x = (r() - 0.5) * 66, north = i % 3; put(x, north ? HIGH - 5.2 - r() * 0.8 : HIGH + 5.6 + r() * 3, x + (r() - 0.5), north ? HIGH - 12 : HIGH); }
  return out;
}
export function buildPeople(solid, { spots, chairs, doors }) {
  const r = rng(902), lanes = [];
  for (const way of [...PAVEMENTS, oval(9.2, 9.2, PLAZA.x, PLAZA.z)]) for (const dir of [1, -1]) lanes.push({ way, dir, off: 0.3, y: 0.02, list: [] });
  const walkLanes = lanes.length;
  for (const q of [0.4, 0.61, 0.82]) lanes.push({ way: oval(RINK.a * q, RINK.b * q, RINK.x, RINK.z), dir: 1, off: 0, y: 0.13, ice: true, list: [] });
  const on = (l, s, o) => { const q = l.way.at(l.dir > 0 ? s : l.way.len - s, o); if (l.dir < 0) q.ry += Math.PI; q.x -= Math.cos(q.ry) * l.off; q.z += Math.sin(q.ry) * l.off; return q; };

  const all = [], add = (home, extra = {}) => {
    const look = outfit(r), kid = extra.kid ?? r() < 0.13, s = (kid ? 0.66 + r() * 0.1 : 1) * 1.12; if (home.ice) look.b[3] += 2048;
    all.push({ id: all.length, look, home, kid, sx: look.wide * s, sy: look.tall * s, v0: (kid ? 1.15 : 1.05) + r() * 0.5, ph0: r() * 6, M: new THREE.Matrix4(), pose: [0, 0, 0, 0], q: {} });
  };
  // strollers, shared out by length
  const total = lanes.slice(0, walkLanes).reduce((a, l) => a + l.way.len, 0);
  lanes.slice(0, walkLanes).forEach((l) => { const n = Math.max(2, Math.round((l.way.len / total) * 96)); for (let i = 0; i < n; i++) add({ lane: l, s: ((i + 0.15 + r() * 0.7) / n) * l.way.len }); });
  [2, 4, 5].forEach((n, i) => { const l = lanes[walkLanes + i]; for (let k = 0; k < n; k++) add({ lane: l, s: ((k + 0.1) / n) * l.way.len, ice: true }, { kid: false }); });
  spots.forEach((p) => add({ at: p })); chairs.forEach((c) => add({ chair: c }, { kid: false }));
  const T = troupe(all.length + 1), away = (o) => ({ x: o.x + Math.sin(o.ry) * 0.6, z: o.z + Math.cos(o.ry) * 0.6 });

  function leave(o) { if (o.lane) { const i = o.lane.list.indexOf(o); if (i >= 0) o.lane.list.splice(i, 1); o.lane = null; } }
  // Set off for wherever this person belongs, in curves all the way.
  function goHome(o, lead = true) {
    const from = o.state === 'door' ? { x: o.x, z: o.z } : null; if (from) { o.x += Math.sin(o.ry) * 3.9; o.z += Math.cos(o.ry) * 3.9; }
    const h = o.home, a = lead ? away(o) : null; let end, tail = [];
    if (h.lane && h.ice) { end = [GATE[0], GATE[1]]; const s = h.lane.way.nearest(GATE[0], GATE[1] + 3).s, q = on(h.lane, s + 1.6), p = on(h.lane, s + 3.2); tail = [[GATE[0] - 0.1, GATE[1] + 2.4], [q.x, q.z], [p.x, p.z]]; o.join = { lane: h.lane, s: (s + 3.2) % h.lane.way.len }; }
    else if (h.lane) { let s = h.lane.way.nearest(o.x, o.z).s; if (h.lane.dir < 0) s = h.lane.way.len - s; s = (s + 1.6) % h.lane.way.len; const p = on(h.lane, s), q = on(h.lane, s + 1.5); end = [p.x, p.z]; tail = [[q.x, q.z]]; o.join = { lane: h.lane, s: (s + 1.5) % h.lane.way.len }; }
    else if (h.chair) { const c = h.chair; end = [c.x + Math.sin(c.ry) * 1.7, c.z + Math.cos(c.ry) * 1.7]; }
    else { const p = h.at, b = [p.x - Math.sin(p.ry) * 1.1, p.z - Math.cos(p.ry) * 1.1]; if (solid.open(...b)) { end = b; tail = [[p.x, p.z]]; } else end = [p.x, p.z]; }
    const pts = solid.route(o.x, o.z, end[0], end[1], a && [a.x, a.z], tail) || [[o.x, o.z], end, ...tail];
    o.steps = !!from; if (from) { pts.unshift([from.x, from.z]); o.x = from.x; o.z = from.z; }
    o.path = new Way(pts); o.ps = 0; o.state = 'route'; o.side = 0;
  }
  function settleIn(o, late) { // already at home, or standing at the nearest door before the first walk
    const h = o.home; leave(o); Object.assign(o, { y: 0.02, v: 0, side: 0, stuck: 0, tip: 0, pose: [o.ph0, 0, 0, 0], start: 0, wait: 0 });
    if (late) {
      if (h.lane) { o.lane = h.lane; o.s = h.s; h.lane.list.push(o); o.state = 'lane'; Object.assign(o, on(h.lane, h.s)); o.y = h.lane.y; }
      else if (h.chair) { o.state = 'sleep'; o.u = 1; lie(o); } else { Object.assign(o, { x: h.at.x, z: h.at.z, ry: h.at.ry, state: 'stand' }); }
      return;
    }
    const p = h.lane ? (h.ice ? { x: GATE[0], z: GATE[1] } : on(h.lane, h.s)) : h.at || h.chair;
    const list = doors.map((d) => ({ d, w: Math.hypot(d.x - p.x, d.z - p.z) + d.n * 5 })).sort((a, b) => a.w - b.w), d = list[0].d;
    Object.assign(o, { x: d.x, z: d.z, ry: d.ry, start: WHEN.people + d.n * 1.1 + r() * 0.5, state: 'door' }); d.n++;
  }
  function lie(o) { const c = o.home.chair, u = ease(o.u), f = 1.7 - u * 0.75; o.x = c.x + Math.sin(c.ry) * f; o.z = c.z + Math.cos(c.ry) * f; o.y = 0.02 + u * 0.2; o.tip = -1.15 * u; o.ry = o.ry0 === undefined ? c.ry : o.ry0 + wrap(c.ry - o.ry0) * Math.min(1, o.u * 1.6); o.pose[1] = 0; o.pose[2] = 0.1 * u; o.pose[3] = 0.9 * u; }
  function reset(late = false) { doors.forEach((d) => (d.n = 0)); lanes.forEach((l) => (l.list.length = 0)); all.forEach((o) => { o.ry0 = undefined; settleIn(o, late); }); lanes.forEach((l) => l.list.sort((a, b) => a.s - b.s)); }

  const player = { on: false, x: 0, y: 0.02, z: 0, ry: 0, v: 0, ph: 0, look: outfit(rng(12)), M: new THREE.Matrix4(), pose: [0, 0, 0, 0], sx: 1.12, sy: 1.14 };
  const walkPose = (o, v, dt) => { const k = clamp(v / 1.75, 0, 1.6), step = 3.6 * Math.sin(0.53 * Math.max(0.25, Math.min(k, 1.7))) * (o.sy / 1.05); o.pose[0] = (o.pose[0] + ((v * dt) / step) * TAU) % (TAU * 50); o.pose[1] += (k - o.pose[1]) * Math.min(1, dt * 7); o.pose[3] += ((k > 1.1 ? 0.95 : 0) - o.pose[3]) * Math.min(1, dt * 6); };
  const near = [], everyone = []; // people off the pavement, in the open: the ones others must watch for
  function look(o, fx, fz) { // how fast to go on, and whether to step aside
    let slow = 1, side = 0;
    for (const p of o.lane ? near : everyone) {
      const dx = p.x - o.x; if (dx > 1.7 || dx < -1.7) continue; const dz = p.z - o.z; if (dz > 1.7 || dz < -1.7 || p === o || (o.lane && p.lane === o.lane)) continue; const d = Math.sqrt(dx * dx + dz * dz); if (d > 1.7) continue;
      const f = dx * fx + dz * fz, l = -dx * fz + dz * fx; if (f < 0.05 || Math.abs(l) > 0.62) continue; // l: how far to my right
      side = l > 0 ? -0.55 : 0.55; if (p !== player && !o.lane && p.v > 0.3 && Math.sin(p.ry) * fx + Math.cos(p.ry) * fz > 0.3) side = 0;
      if (d < 1.0 && (p === player || p.id < o.id || p.v < 0.1 || side === 0)) slow = Math.min(slow, d < 0.62 ? 0 : 0.45);
    }
    return [slow, side];
  }
  function step(o, dt, now, cars) {
    if (now < o.start) return; const q = o.q;
    if (o.state === 'door') goHome(o);
    if (o.state === 'lane') {
      const l = o.lane, L = l.list, i = L.indexOf(o), n = L[(i + 1) % L.length], gap = n === o ? 99 : (n.s - o.s + l.way.len) % l.way.len;
      const [slow, side] = l.ice ? [1, 0] : look(o, Math.sin(o.ry), Math.cos(o.ry)), want = Math.min(l.ice ? 1.9 + (o.id % 5) * 0.12 : o.v0, Math.max(0, (gap - (l.ice ? 1.5 : 0.95)) * 1.3)) * (o.stuck > 3 ? 1 : slow);
      o.stuck = slow === 0 ? o.stuck + dt : Math.max(0, o.stuck - dt * 0.5); o.v += clamp(want - o.v, -4 * dt, 1.6 * dt); o.s = (o.s + o.v * dt) % l.way.len; o.side += clamp(side * (o.stuck > 3 ? 0 : 1) - o.side, -0.9 * dt, 0.9 * dt);
      on(l, o.s, q); if (o.side && !solid.open(q.x - Math.cos(q.ry) * o.side, q.z + Math.sin(q.ry) * o.side)) o.side *= 0.7; o.x = q.x - Math.cos(q.ry) * o.side; o.z = q.z + Math.sin(q.ry) * o.side; o.y = l.y; o.ry += wrap(q.ry - o.ry) * Math.min(1, dt * 9);
      if (l.ice) { o.pose[0] += dt * 2.3; const w = Math.sin(o.pose[0]); o.pose[1] += (0.55 - o.pose[1]) * dt * 2; o.pose[2] = 0.5 + 0.12 * w; o.pose[3] = 0.25; o.roll = 0.1 * w; o.tip = 0.13; } else walkPose(o, o.v, dt);
    } else if (o.state === 'route') {
      const fx = Math.sin(o.ry), fz = Math.cos(o.ry), left = o.path.len - o.ps, hurry = now < WHEN.end - 4 ? 2.9 : o.v0 * 1.25;
      let car = false, [slow, side] = look(o, fx, fz); for (const c of cars) { const dx = o.x + fx * 0.7 - c.x, dz = o.z + fz * 0.7 - c.z; if (dx * dx + dz * dz > 16) continue; const a = dx * Math.sin(c.ry) + dz * Math.cos(c.ry), b = dx * Math.cos(c.ry) - dz * Math.sin(c.ry); if (Math.abs(a) < 2.6 && Math.abs(b) < 1.35) { slow = 0; if (o.stuck < 9) car = true; } }
      o.stuck = slow === 0 ? o.stuck + dt : Math.max(0, o.stuck - dt * 0.5); if (o.stuck > 3.5 && !car) { slow = 1; side = 0; } if (left < 1.2) side = 0;
      const want = Math.min(hurry, o.join ? 9 : 0.35 + left * 1.6) * slow; o.v += clamp(want - o.v, -7 * dt, 3 * dt); o.ps += o.v * dt; o.side += clamp(side - o.side, -1.1 * dt, 1.1 * dt);
      o.path.at(Math.min(o.ps, o.path.len), q); const sx = q.x - Math.cos(q.ry) * o.side, sz = q.z + Math.sin(q.ry) * o.side; if (o.side === 0 || solid.open(sx, sz)) { o.x = sx; o.z = sz; } else { o.x = q.x; o.z = q.z; o.side = 0; }
      o.y = 0.02 + (o.steps ? 0.57 * (1 - ease(clamp((o.ps - 1.6) / 1.4, 0, 1))) : 0) + (o.home.ice && left < 5 ? 0.11 * ease(clamp((5 - left) / 1.5, 0, 1)) : 0); o.ry += wrap(q.ry - o.ry) * Math.min(1, dt * 8 * Math.min(1, o.v * 1.5)); o.tip = 0; o.roll = 0; walkPose(o, o.v, dt); o.pose[2] *= 0.9;
      if (o.ps >= o.path.len) arrive(o);
    } else if (o.state === 'wait') { o.v = 0; walkPose(o, 0, dt); arrive(o);
    } else if (o.state === 'stand') { walkPose(o, 0, dt); o.v = 0; const t = now + o.ph0; o.roll = 0.018 * Math.sin(t * 0.9); o.pose[2] = 0.04 + 0.03 * Math.sin(t * 0.7); o.pose[3] = 0.5 + 0.35 * Math.sin(t * 0.35);
    } else if (o.state === 'sit') { o.u = Math.min(1, o.u + dt / 1.1); lie(o); if (o.u >= 1) o.state = 'sleep';
    } else if (o.state === 'sleep') { o.y = 0.22 + 0.012 * Math.sin(now * 1.4 + o.ph0);
    } else if (o.state === 'air') {
      const hit = fly(o, dt, solid, inTown); o.tip += o.spin * dt; o.pose[0] += dt * 13; o.pose[1] = 0.9; o.pose[2] = 1.3; o.pose[3] = 0.4;
      if (hit === 'ground') { const v = -o.vy; if (v > 5) { o.vy = v * 0.32; o.vx *= 0.55; o.vz *= 0.55; o.spin *= 0.6; } else { o.state = 'down'; o.t = 0; o.tip = wrap(o.tip); o.tip0 = o.tip; o.lay = o.tip > 0 ? Math.PI / 2 : -Math.PI / 2; o.y = 0.02; } }
    } else if (o.state === 'down') {
      o.t += dt; const a = ease(clamp(o.t / 0.25, 0, 1)), b = ease(clamp((o.t - 1.3) / 1, 0, 1)); o.tip = (o.tip0 + (o.lay - o.tip0) * a) * (1 - b); o.pose[1] += ((b > 0 && b < 1 ? 0.7 : 0) - o.pose[1]) * dt * 6; o.pose[2] += ((b < 0.6 ? 0.7 : 0) - o.pose[2]) * dt * 5; o.pose[3] = 0.6 * Math.sin(b * Math.PI);
      if (b >= 1) { o.tip = 0; o.v = 0; o.stuck = 0; goHome(o); }
    }
  }
  function arrive(o) {
    const j = o.join; o.join = o.home.lane ? j : null;
    if (o.home.lane) { const L = j.lane, need = L.ice ? 1.6 : 0.85; if (L.list.some((p) => { const d = Math.abs(p.s - j.s); return Math.min(d, L.way.len - d) < need; })) { o.state = 'wait'; return; } o.lane = L; o.s = j.s; L.list.push(o); L.list.sort((a, b) => a.s - b.s); o.state = 'lane'; o.join = null; o.side = 0; }
    else if (o.home.chair) { o.state = 'sit'; o.u = 0; o.ry0 = o.ry; } else o.state = 'stand';
  }
  const U = new THREE.Vector3(), S = new THREE.Vector3(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ');
  function matrix(o) { // tumbling and lying down turn about the middle of the body
    const h = 0.9 * o.sy, tip = o.tip || 0, flat = o.state === 'down' || o.state === 'air' || o.state === 'held'; E.set(tip, o.ry, o.roll || 0); Q.setFromEuler(E); S.set(o.sx, o.sy, o.sx); P.set(o.x, o.y, o.z);
    if (flat) { const c = h * Math.abs(Math.cos(tip)) + 0.17 * Math.abs(Math.sin(tip)); P.y += c; P.sub(U.set(0, h, 0).applyQuaternion(Q)); }
    o.M.compose(P, Q, S);
  }
  const shown = [];
  function update(dt, now, cars, shade, cam) {
    near.length = everyone.length = 0; if (player.on) { near.push(player); everyone.push(player); } for (const o of all) if (now >= o.start && /route|wait|down|stand/.test(o.state)) near.push(o); for (const o of all) if (now >= o.start && !/door|sleep|air|held/.test(o.state) && !o.home.ice) everyone.push(o);
    for (const l of lanes) for (let i = 1; i < l.list.length; i++) if (l.list[i].s < l.list[i - 1].s) { l.list.sort((a, b) => a.s - b.s); break; }
    shown.length = 0;
    for (const o of all) { step(o, dt, now, cars); if (now < o.start || o.state === 'door') continue; matrix(o); shown.push(o); }
    if (player.on) { walkPose(player, player.v, dt); player.roll = 0; matrix(player); shown.push(player); }
    if (cam) T.draw(shown, cam);
    if (shade) for (const o of shown) { if (o.state === 'sleep') continue; const y = o.state === 'air' || o.state === 'held' ? solid.topAt(o.x, o.z) : 0, f = clamp(1 - (o.y - y) / 14, 0.25, 1); shade.add(o.x + 0.12, Math.max(y, o.lane?.ice ? 0.12 : 0) + 0.035, o.z - 0.1, o.ry, 0.95 * o.sx * f, (o.state === 'down' ? 1.9 : 0.95) * o.sx * f); }
  }
  return {
    group: T.group, troupe: T, all, lanes, player, reset, update, shown,
    grab(o) { leave(o); o.state = 'held'; o.tip = 0; o.roll = 0; o.join = null; o.v = 0; }, 
    hold(o, x, y, z, t) { o.x = x; o.y = y; o.z = z; o.pose[0] = t * 9; o.pose[1] = 0.55; o.pose[2] = 1.1 + 0.2 * Math.sin(t * 8); o.roll = 0.12 * Math.sin(t * 6); },
    toss(o, v) { o.state = 'air'; o.sail = 0; o.vx = v.x; o.vy = v.y; o.vz = v.z; const h = Math.hypot(v.x, v.z); if (h > 0.5) o.ry = Math.atan2(v.x, v.z); o.spin = clamp(h * 0.55, 0.6, 9); o.stuck = 0; },
  };
}
