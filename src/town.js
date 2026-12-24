// Everything that stands or moves in the town. The page draws it; scripts/check-planes.mjs checks the very same objects.
import * as THREE from 'three';
import { alive } from './alive.js';
import { lod } from './kit.js';
import { crowd, model, lockDetail, detail, crowds, models } from './detail.js';
import { WHEN, PATH, beginsAt } from './opening.js';
import { buildSanta } from './santa.js';
import { buildTraffic } from './traffic.js';
import { buildPeople, standing } from './people.js';
import { CABLE_PARTS, buildCable } from './cable.js';
import { buildSolid } from './roads.js';
import { blobs } from './shade.js';
import { housePlots, groundTexture, PLAZA, HIGH, LOW } from './layout.js';
import { HOUSE_TYPES } from './houses.js';
import { SHOPS, buildShop, signMesh, shopX } from './shops.js';
import { christmasTree, treeLights, carousel, LANDMARKS, rinkIce } from './landmarks.js';
import { buildNature, snowfall, lightPools } from './nature.js';
import { buildTrack, buildTrain } from './railway.js';
import { buildProps, buildSmoke } from './props.js';

export function buildTown(scene) {
  // Every block knows its landing time; the opening clock (uBuild) does the rest.
  const plots = housePlots(65), smoke = [], begins = beginsAt;
  plots.forEach((p) => { p.start = begins(p); });
  HOUSE_TYPES.forEach((make, i) => {
    const own = [], list = plots.filter((p) => p.type === i);
    if (!list.length) return;
    const full = make(own);
    crowd(() => (lod.low ? make() : full).geo(), list, 85, { name: 'house ' + 'ABECDF'[i] });
    list.forEach((p, j) => { if (j % 3 !== 1) own.forEach(([x, y, z]) => smoke.push([p.x + Math.cos(p.ry) * x + Math.sin(p.ry) * z, y, p.z - Math.sin(p.ry) * x + Math.cos(p.ry) * z, p.start + full.done])); });
  });
  const nature = buildNature(plots, groundTexture(plots), crowd);
  scene.add(nature);
  [3, 4, 2, 5, 1, 6, 0, 7].forEach((i, n) => model((s) => buildShop(i, s, WHEN.shops + n * 0.34), 85, smoke, null, 'shop ' + SHOPS[i].name)); // from the middle of the street outwards
  LANDMARKS.forEach(({ at, make }, i) => model((s) => make(s, begins(at)), 85, smoke, null, ['chapel', 'inn', 'workshop', 'station', 'rink fence'][i] || 'stall ' + (i - 4)));
  CABLE_PARTS.forEach(([name, at, make]) => model(() => make(name === 'cables' ? 17 : begins(LOW) + 0.4), 110, [], null, name));
  const ice = rinkIce(), signs = signMesh(), track = buildTrack(); scene.add(ice);
  scene.add(signs);
  model((s) => christmasTree(s, WHEN.tree), 95, [], PLAZA, 'big tree');
  const sparkle = alive(treeLights(WHEN.tree).mesh()); sparkle.position.set(PLAZA.x, 0, PLAZA.z); scene.add(sparkle);
  const ride = carousel(begins({ x: -16, z: 0.5 })), horses = ride.userData.spin; alive(horses); scene.add(ride);
  const props = buildProps(plots, crowd);
  lightPools(nature.userData.disc, plots, props.lamps);
  scene.add(track, alive(props.wires), detail);
  // what is solid, then everyone who has to walk or drive round it
  const solid = buildSolid(crowds, models, [['carousel', ride.children[0]], ['carousel', horses]]);
  const doors = plots.map((p) => { const s = Math.sin(p.ry), c = Math.cos(p.ry); return { x: p.x + s * 2.6, z: p.z + c * 2.6, ry: p.ry, n: 0 }; });
  for (let i = 0; i < 8; i++) doors.push({ x: shopX(i) + 2.45, z: HIGH - 8, ry: 0, n: 0 });
  doors.push({ x: 0, z: -47.4, ry: 0, n: 0 }, { x: -29.3, z: -38.6, ry: 0.62, n: 0 }, { x: 30.4, z: -38, ry: -0.55, n: 0 });
  const shade = blobs(220), people = buildPeople(solid, { spots: standing(solid), chairs: props.chairs, doors }), cars = buildTraffic(solid), cable = buildCable(18.4);
  const train = buildTrain(), puffs = buildSmoke(smoke, train.chimneyPos), flakes = snowfall(), santa = buildSanta(smoke);
  [shade.mesh, train.group, cars.group, people.group, cable.group, puffs.mesh, flakes, santa.group].forEach((o) => scene.add(alive(o)));
  [sparkle, horses, props.wires].forEach((o) => (o.frustumCulled = false));
  lockDetail(PATH);
  return { plots, nature, ice, signs, sparkle, ride, horses, cars, props, track, train, people, shade, solid, cable, puffs, flakes, santa };
}
