// The opening: what happens when (seconds on the opening clock), and where the camera is.
import * as THREE from 'three';

export const WHEN = {
  shops: 2.6, town: 5.2, townSpread: 9, // houses and landmarks start by distance from the High Street
  trees: 17.2, props: 18, cars: 18.6, people: 19.6, wires: 21.4, train: 19, skaters: 20.6,
  tree: 23.4, dusk: 28.6, night: 32.2, lights: 32.8, santa: 34.6, end: 44,
  still: 31.6, // from here on nothing on the ground arrives any more
};
// Start time that ripples outwards from the middle of the High Street.
export const spread = (o, from, over) => from + (Math.min(105, Math.hypot(o.x * 0.75, o.z - 44)) / 105) * over;

// Houses between the camera and the High Street wait until the camera has risen above them.
export const beginsAt = (o) => { const t = spread(o, WHEN.town, WHEN.townSpread); return o.z > 50 && Math.abs(o.x) < 62 ? Math.max(t, 9.8) : t; };

const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const HOME = { p: V(48, 80, 208), t: V(0, 17, -14) };
const KEYS = [ // time, camera, target
  [0, V(76, 236, 372), V(0, 0, 4)],
  [2.4, V(62, 176, 300), V(-1, 0, 12)],
  [6.2, V(-14, 34, 116), V(-9, 3, 40)],
  [9.4, V(6, 27, 101), V(2, 5, 34)],
  [13.6, V(44, 50, 118), V(10, 4, 14)],
  [18, V(66, 74, 142), V(6, 2, 0)],
  [22.6, V(38, 44, 96), V(2, 5, -6)],
  [27.6, V(17, 27, 56), V(0, 9.5, -12)],
  [31.6, V(40, 74, 172), V(0, 9, -13)],
  [35, HOME.p, HOME.t],
  [WHEN.end, HOME.p, HOME.t],
];
const spline = (n) => { // smooth through unevenly spaced keys: cubic Hermite with averaged slopes
  const slope = KEYS.map((k, i) => {
    if (i === 0 || i >= KEYS.length - 2) return V(0, 0, 0);
    const a = KEYS[i - 1], b = KEYS[i + 1], s0 = k[n].clone().sub(a[n]).divideScalar(k[0] - a[0]), s1 = b[n].clone().sub(k[n]).divideScalar(b[0] - k[0]), h0 = k[0] - a[0], h1 = b[0] - k[0];
    return s0.multiplyScalar(h1).add(s1.multiplyScalar(h0)).divideScalar(h0 + h1);
  });
  return (t, out) => {
    let i = 0; while (i < KEYS.length - 2 && t > KEYS[i + 1][0]) i++;
    const a = KEYS[i], b = KEYS[i + 1], h = b[0] - a[0], u = Math.max(0, Math.min(1, (t - a[0]) / h)), u2 = u * u, u3 = u2 * u;
    return out.copy(a[n]).multiplyScalar(2 * u3 - 3 * u2 + 1).addScaledVector(slope[i], h * (u3 - 2 * u2 + u)).addScaledVector(b[n], 3 * u2 - 2 * u3).addScaledVector(slope[i + 1], h * (u3 - u2));
  };
};
export const cameraAt = spline(1), targetAt = spline(2);
// Camera stops along the way, used to choose which buildings are shown in full detail for the whole opening.
export const PATH = Array.from({ length: 80 }, (_, i) => { const t = (i / 79) * 35; return { t, p: cameraAt(t, V(0, 0, 0)) }; });

const S = THREE.MathUtils.smoothstep;
export const duskAt = (t) => S(t, WHEN.dusk, WHEN.night);
export const lightsAt = (t) => S(t, WHEN.lights, WHEN.lights + 0.35); // every lamp, window and bulb together
