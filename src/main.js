import '@fontsource/caprasimo/latin-400.css';
import '@fontsource/figtree/latin-600.css';
import '@fontsource/figtree/latin-700.css';
import '@fontsource/figtree/latin-800.css';
import './style.css';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createPipeline } from './pipeline.js';
import { buildTown } from './town.js';
import { uTime, uBuild, uLights } from './kit.js';
import { updateDetail, setReach } from './detail.js';
import { WHEN, HOME, cameraAt, targetAt, duskAt, lightsAt } from './opening.js';
import { createBar } from './bar.js';
import { sky, uDusk, heightAt } from './nature.js';
import { createPlay } from './play.js';

const T0 = performance.now();
const canvas = document.getElementById('scene');
await new Promise((r) => setTimeout(r, 40)); // let the name paint before the heavy work
await Promise.all([document.fonts.load('800 40px Figtree', "Santa's & Nap"), document.fonts.load('400 40px Caprasimo')]);

const renderer = new THREE.WebGLRenderer({ canvas, powerPreference: 'high-performance', antialias: false, stencil: false, depth: false });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.shadowMap.autoUpdate = false; // the town stands still, so its shadows are drawn once

const scene = new THREE.Scene();
scene.fog = new THREE.Fog('#c4d9f2', 250, 800);
const camera = new THREE.PerspectiveCamera(36, 1, 5, 1400);
camera.position.copy(HOME.p);

// ---- Light: neutral winter sun, blue sky fill -------------------------------
const sun = new THREE.DirectionalLight('#ffffff', 3.05);
sun.position.set(-120, 125, 88);
sun.castShadow = true;
sun.shadow.mapSize.set(4096, 4096);
Object.assign(sun.shadow.camera, { left: -118, right: 118, top: 100, bottom: -100, near: 10, far: 420 });
sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.06; sun.shadow.radius = 2.2;
const fill = new THREE.HemisphereLight('#bcd6ff', '#c3d4ee', 1.5);
scene.add(sun, fill, sky());

// ---- Town ---------------------------------------------------------------------
const town = buildTown(scene), { plots, nature, ride, horses, cars, train, people, shade, cable, puffs, flakes, santa } = town;

// ---- Effects --------------------------------------------------------------------
sun.layers.enableAll(); fill.layers.enableAll();
const view = createPipeline(renderer, scene, camera);

// ---- Camera: drag, zoom, tour ------------------------------------------------------
const controls = new OrbitControls(camera, canvas);
controls.target.copy(HOME.t);
Object.assign(controls, { enableDamping: true, dampingFactor: 0.06, minDistance: 22, maxDistance: 275, minPolarAngle: 0.35, maxPolarAngle: 1.36, rotateSpeed: 0.55, zoomSpeed: 0.8, screenSpacePanning: false });
controls.addEventListener('change', () => { const t = controls.target; t.x = THREE.MathUtils.clamp(t.x, -88, 88); t.z = THREE.MathUtils.clamp(t.z, -100, 90); t.y = THREE.MathUtils.clamp(t.y, 0, 18); });

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const STOPS = [
  { name: 'The High Street', p: V(-24, 19, 69), t: V(-18, 3.4, 38) },
  { name: 'The High Street, still closed', p: V(28, 13, 71), t: V(18, 3.6, 38) },
  { name: 'The square', p: V(18, 22, 44), t: V(0, 6.5, -12) },
  { name: 'The carousel', p: V(-20, 10, 24), t: V(-16, 3, 0) },
  { name: 'The ice rink', p: V(23, 12, 22), t: V(15.5, 0.6, -1) },
  { name: 'The Oversleep Inn', p: V(-12, 12, -9), t: V(-30, 6, -40) },
  { name: 'The chapel', p: V(12, 14, -14), t: V(0, 8.5, -52) },
  { name: "Santa's Workshop, nobody in", p: V(12, 11, -10), t: V(31, 5, -40) },
  { name: 'The 4:15, going nowhere', train: true },
];
const play = createPlay({ camera, controls, canvas, town, busy: () => opening || fading || (tour && tour.i >= 0), touched: () => { free = true; } });
const btn = document.getElementById('tour'), bar = createBar(), name = (b, text) => { b.querySelector('span').textContent = text; };
const FLY = 3.2, STAY = 4.2;
let tour = null; // { i, time, fp, ft }
const label = (s) => bar.say(s);
const ease = (x) => x * x * x * (x * (6 * x - 15) + 10);
const dest = (stop) => {
  if (!stop.train) return stop;
  const q = train.head(), a = train.ahead(25), l = Math.hypot(a.x, a.z); // ride just ahead of the engine, looking back
  return { p: V(a.x * (1 + 5 / l), 7, a.z * (1 + 5 / l)), t: V(q.x, 2.6, q.z) };
};
const go = (i) => { tour = { i, time: 0, fp: camera.position.clone(), ft: controls.target.clone() }; label(''); };
function setTour(on) { if (on && play.mode) setMode(''); play.fly = null; play.hide(); name(btn, on ? 'Stop the tour' : 'Take the tour'); controls.enabled = !on; if (on) go(0); else { go(-1); } }
btn.addEventListener('click', () => setTour(!tour || tour.i < 0));
// Walking and riding: one button each, pressed again to stop
const whole = document.getElementById('whole'), modes = { walk: document.getElementById('walk'), ride: document.getElementById('ride') }, words = { walk: ['Take a walk', 'Stop walking'], ride: ['Ride with Santa', 'Get off'] };
function backUp() { play.zoomed = false; play.hide(); controls.enabled = false; play.goTo(HOME.p.clone(), HOME.t.clone(), 2.2); play.fly.done = () => { controls.enabled = true; }; }
function setMode(m) {
  if (tour) { tour = null; name(btn, 'Take the tour'); }
  setReach(m === 'walk' ? 0.4 : m === 'ride' ? 0.3 : 1);
  if (m) play.enter(m); else if (play.mode) { play.leave(); backUp(); }
  for (const k in modes) { name(modes[k], words[k][+(k === m)]); modes[k].setAttribute('aria-pressed', k === m); }
  label('');
}
for (const k in modes) modes[k].addEventListener('click', (e) => { free = true; if (e.detail) e.currentTarget.blur(); setMode(play.mode === k ? '' : k); });
whole.addEventListener('click', backUp);
addEventListener('keydown', (e) => { if (e.key !== 'Escape') return; if (opening) skip(); else if (tour && tour.i >= 0) setTour(false); else if (play.mode) setMode(''); else if (play.zoomed) backUp(); });
function stepTour(dt) {
  tour.time += dt;
  const home = tour.i < 0, d = home ? HOME : dest(STOPS[tour.i]), k = Math.min(1, tour.time / FLY), e = ease(k);
  camera.position.lerpVectors(tour.fp, d.p, e); camera.position.y += Math.sin(e * Math.PI) * Math.min(26, tour.fp.distanceTo(d.p) * 0.16);
  controls.target.lerpVectors(tour.ft, d.t, e);
  camera.lookAt(controls.target);
  if (home) { if (k >= 1) { tour = null; controls.enabled = true; } return; }
  if (k > 0.72) label(STOPS[tour.i].name);
  if (tour.time > FLY + STAY) tour.i + 1 < STOPS.length ? go(tour.i + 1) : setTour(false);
}

// ---- The opening ---------------------------------------------------------------------
const page = document.documentElement, still = matchMedia('(prefers-reduced-motion: reduce)').matches;
let clock = 0, opening = true, fading = false, frames = 0, spin = 0, hold = null;
const mixC = (c, a, b, k) => c.set(a).lerp(tmp.set(b), k), tmp = new THREE.Color();
// d: 0 bright winter day, 1 dark blue night. l: every window, lamp and bulb.
function mood(d, l) {
  uDusk.value = d; uLights.value = l; view.setNight(d);
  sun.intensity = 3.3 + (0.62 - 3.3) * d; mixC(sun.color, '#ffffff', '#a9c2ff', d);
  fill.intensity = 2.5 + (0.95 - 2.5) * d; mixC(fill.color, '#cfe1ff', '#6f92e6', d); mixC(fill.groundColor, '#d3e0f2', '#5f7ccb', d);
  mixC(scene.fog.color, '#c9ddf5', '#283d6d', d);
  nature.userData.disc.material.emissiveIntensity = 0.42 * l;
  page.classList.toggle('night', d > 0.5);
}
// The Day / Night button: the sky turns over a second and a half, the lights come on halfway.
const sunBtn = document.getElementById('sun'), sky2 = { at: 1, to: 1 };
const paint = () => { const s = THREE.MathUtils.smoothstep; mood(s(sky2.at, 0, 1), s(sky2.at, 0.5, 0.8)); };
function setNight(on, now) { sky2.to = +on; if (now) sky2.at = +on; name(sunBtn, on ? 'Day' : 'Night'); sunBtn.classList.toggle('to-day', !!on); sunBtn.setAttribute('aria-label', on ? 'Switch to day' : 'Switch to night'); }
sunBtn.addEventListener('click', (e) => { if (e.detail) e.currentTarget.blur(); setNight(!sky2.to, still); if (still) { paint(); settle = Math.max(settle, 2); } });
function begin(at = 0) { // (re)start the clock; the picture is faded out while this happens
  if (tour) { tour = null; name(btn, 'Take the tour'); label(''); }
  setNight(true, true);
  if (play.mode) { play.leave(); setMode(''); } play.fly = null; play.held = null; play.zoomed = false; play.hide(); camera.near = 5; camera.updateProjectionMatrix();
  clock = at; opening = at < WHEN.end; frames = 0; spin = 0; free = false;
  train.reset(); people.reset(at >= WHEN.end); cars.reset(); cable.reset(); santa.reset();
  page.classList.toggle('opening', opening); controls.enabled = !opening;
  camera.position.copy(cameraAt(at, new THREE.Vector3())); controls.target.copy(targetAt(at, new THREE.Vector3())); camera.lookAt(controls.target);
  view.live = true; settle = 3;
}
let free = false; // until the visitor moves the camera, keep the exact models the opening ended on
let settle = 3; // frames still to draw in full after the opening, to fix the final shadows
const jump = (at) => { if (fading) return; fading = true; page.classList.remove('ready'); setTimeout(() => { begin(at); fading = false; shown = false; }, 480); };
const skip = () => jump(WHEN.end);
document.getElementById('replay').addEventListener('click', () => jump(0));
document.getElementById('skip').addEventListener('click', skip);

// ---- Size and loop -----------------------------------------------------------------
function resize() {
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  view.setSize(innerWidth, innerHeight);
  flakes.material.uniforms.uPx.value = view.still; santa.dust.u.uPx.value = (innerHeight * view.still) / (2 * Math.tan((camera.fov * Math.PI) / 360));
}
addEventListener('resize', resize); resize();
begin(still ? WHEN.end : 0);

const timer = new THREE.Timer(), origin = new THREE.Vector3(0, 0, 10);
controls.addEventListener('start', () => { free = true; }); btn.addEventListener('click', () => { free = true; });
let shown = false;
const inTheWay = (o) => o === people.player || /route|wait|down/.test(o.state);
let lastDraw = 0;
function frame(now) {
  requestAnimationFrame(frame);
  // resting behind another window: draw gently and leave the graphics chip to whatever is being used
  const resting = !opening && !tour && !play.mode && !play.held && !fading && settle <= 0 && sky2.at === sky2.to && !document.hasFocus();
  if (resting && now - lastDraw < 48) return;
  lastDraw = now;
  timer.update(now);
  const raw = timer.getDelta(), dt = Math.min(raw, 0.05), t = (uTime.value += dt);
  if (hold !== null) clock = hold; else if (shown) clock += dt; // the clock waits for the first finished picture
  uBuild.value = clock; frames++;
  train.update(dt, clock); puffs.update(t, dt, clock); santa.update(dt, clock); cable.update(dt, clock);
  shade.begin(); people.update(dt, clock, cars.all, shade, camera.position); cars.update(dt, clock, people.shown.filter(inTheWay), shade); shade.end();
  spin += dt * 0.28 * THREE.MathUtils.smoothstep(clock, ride.userData.done + 0.4, ride.userData.done + 4); horses.rotation.y = spin;
  if (opening) {
    mood(duskAt(clock), lightsAt(clock));
    cameraAt(clock, camera.position); targetAt(clock, controls.target); camera.lookAt(controls.target);
    if (clock >= WHEN.end) { opening = false; page.classList.remove('opening'); controls.enabled = true; controls.update(); }
  } else if (tour) stepTour(dt); else if (!play.step(dt)) { controls.update(); const floor = heightAt(camera.position.x, camera.position.z) + 7; if (camera.position.y < floor) { camera.position.y = floor; camera.lookAt(controls.target); } }
  const turning = !opening && sky2.at !== sky2.to;
  if (turning) { const d = sky2.to - sky2.at; sky2.at = Math.abs(d) < dt / 1.6 ? sky2.to : sky2.at + (Math.sign(d) * dt) / 1.6; paint(); }
  bar.step({ opening, shown, tour: tour && tour.i >= 0, play, still: !opening && !tour && !fading, walked: people.player.v });
  play.pin(); page.classList.toggle('playing', !!play.mode); page.classList.toggle('zoomed', play.zoomed && !play.mode && !tour);
  const away = Math.max(0, camera.position.distanceTo(origin) - 235); scene.fog.near = 250 + away; scene.fog.far = 800 + away * 1.6;

  if (opening && clock < WHEN.still) { // things are landing: shadows follow them
    updateDetail(camera, true, 15);
    if (hold !== null || frames % 2 === 1) renderer.shadowMap.needsUpdate = true;
  } else if (settle > 0) { // everything is in place: draw the final shadow once, with nothing left out
    updateDetail(camera, true, 1e4); if (!opening) paint();
    renderer.shadowMap.needsUpdate = settle === 3; settle--;
  } else updateDetail(camera, opening || !free, opening ? 4 : 0);
  view.live = opening ? clock < WHEN.lights + 0.6 || clock < 35.2 : settle > 0 || turning;
  view.setFilm((view.live && opening) || !!play.mode); view.setLight(!!play.mode);
  if (!resting) view.watch(raw);
  view.render(dt);
  if (!shown && !fading && view.ready() && frames > 3) { shown = true; page.classList.add('ready'); }
}
requestAnimationFrame(frame);
if (import.meta.env.DEV) window.__town = { setReach, setNight, sun, fill, uDusk, uLights, WHEN, uBuild, scrub(t) { hold = t; if (t !== null) { opening = true; clock = t; settle = 3; } }, get clock() { return clock; }, begin, jump, santa, cars, people, play, town, setMode, frameAt: () => frames, boot: performance.now() - T0, train, renderer, scene, camera, controls, view, plots, THREE, setTour, get tour() { return tour; } };
