// Old black street lamps in the garden and on the pavement, and more pretty lamps in the shop.
// At night they glow: a pool of light on the ground, a soft halo, and three real lights that follow the player.
// See FEATURES.md for what a feature can do.
import * as T from '../vendor/three.js';
import { Mesher, inPieces } from './mesher.js';
import { sky } from './sky.js';

const FH = 4.5, NF = 9; // floor height and number of floors, the same as world.js
const IRON = '#23283a', WHITE = '#ffffff', WARM = '#ffd9a0', BULB = '#fff6d8';
const WARM_C = new T.Color(WARM), GAZEBO_FLOOR = .2; // just above the garden house's floor
const GLASS_DAY = new T.Color('#c9d3da'), GLASS_NIGHT = new T.Color('#ffe2a0'); // pale grey by day, warm yellow at night
const SHOP_COLS = ['#ffb7c5', '#ffd6a5', '#c7f0d8', '#b5d8ff', '#e0c3ff', '#fff3a3', '#ffc9de', '#bff0f0', '#ffe0b3'].map(c => new T.Color(c));
const SHOP_SPOTS = [[-9, -7.6], [-2.5, -7.6], [9, -7.6], [-9, 6.5], [3, 7.4], [-1, 1.5]]; // six per floor, clear of the stairs and the signs
const PAVEMENT = [[-14, 17.4], [14, 17.4], [-21, 17.4], [21, 17.4]]; // old lamps; the modern ones at x +-8.5 stay as they are
const FARM_LAMPS = [[34.4, -36.6], [41.2, -24.2], [40.6, -39.2], [49.5, -22.6], [12.8, -72.4], [-16.6, -72.6], [-28, -74.5]]; // the farm: path, hens, meadow, cocoa; and the yards of the windmill and the bakery
const MODERN = [[-8.5, 17.2], [8.5, 17.2]];
const Q0 = new T.Quaternion(), QFLAT = new T.Quaternion().setFromEuler(new T.Euler(-Math.PI / 2, 0, 0)); // QFLAT lies a plane on the ground
const v = (x, y, z) => new T.Vector3(x, y, z);
const TRY = [[0, 0], [0, .6], [0, -.6], [.6, 0], [-.6, 0], [0, 1.2], [0, -1.2], [1.2, 0], [-1.2, 0]]; // small moves when a spot is taken

// Where the garden lamps stand: 7 along the path, 2 double lamps by the gazebo, one by the pond, the blanket and the flower stall.
// A lamp is never nearer than 0.9 to a flower spot, or inside a tree, or on the path.
export function gardenSpots(D) {
  const free = (x, z) => Math.abs(x - D.pathX(z)) >= 1.5 && D.SPOTS.every(s => Math.hypot(s.x - x, s.z - z) >= .9) && D.TREES.every(([a, b, r]) => Math.hypot(a - x, b - z) >= r + 1.2);
  const near = make => { for (const [dx, dz] of TRY) { const p = make(dx, dz); if (free(p[0], p[1])) return p; } return null; };
  const out = [], add = (p, kind) => { if (p) out.push({ x: p[0], z: p[1], kind }); };
  for (let i = 0; i < 7; i++) { const z0 = -19 - i * 6, side = i % 2 ? -1 : 1; add(near((dx, dz) => [D.pathX(z0 + dz) + side * 1.6, z0 + dz]), 's'); }
  add(near((dx, dz) => [-6.6 + dx, -60 + dz]), 'd'); add(near((dx, dz) => [6.6 + dx, -60 + dz]), 'd'); // beside the gazebo at (0, -60)
  const [px, pz, pr] = D.POND;
  add(near((dx, dz) => [px + (pr + .8) * Math.cos(.5) + dx, pz + (pr + .8) * Math.sin(.5) + dz]), 's'); // at the pond's edge
  add(near((dx, dz) => [D.BLANKET[0] + D.BLANKET[2] + 1.2 + dx, D.BLANKET[1] + dz]), 's'); // near the blanket
  add(near((dx, dz) => [16 + dx, -14.5 + dz]), 's'); // near the flower stall
  return out;
}

// Geometry, made once. Cylinders have radius 1 and height 1, so a scale sets their size.
function shapes() {
  return {
    cyl: new T.CylinderGeometry(1, 1, 1, 8),
    frust: new T.CylinderGeometry(.6, 1, 1, 8), // narrow at the top: the pole and the base
    glass: new T.CylinderGeometry(1, .72, 1, 6, 1, true), // six sides, wider at the top
    hex: new T.CylinderGeometry(1, 1, 1, 6), // rims of the lantern
    cup: new T.CylinderGeometry(1, .42, 1, 6), // closed bottom of the lantern
    roof: new T.CylinderGeometry(.04, 1, 1, 6), // pointed roof
    box: new T.BoxGeometry(1, 1, 1),
    ball: new T.IcosahedronGeometry(1, 0),
    shade: new T.CylinderGeometry(.1, .27, .26, 12, 1, true) // cone-shaped shade for the shop, open at the bottom
  };
}

function glowTexture() { // a soft round dot, used for the pools of light and the halos
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,226,160,1)'); gr.addColorStop(.35, 'rgba(255,226,160,.45)'); gr.addColorStop(1, 'rgba(255,226,160,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  return new T.CanvasTexture(c);
}

export const css = '';

export function make(ctx) {
  const { scene, camera, P, D, circles } = ctx;
  const U = shapes();

  // One lantern at (x, y, z), where y is the bottom of its glass. s is its size. Iron goes to M, glass to G.
  const M = new Mesher(), G = new Mesher();
  const part = (mesh, geo, x, y, z, sx, sy, sz, c) => mesh.add(geo, new T.Matrix4().compose(v(x, y, z), Q0, v(sx, sy, sz)), c);
  function lantern(x, y, z, s) {
    part(M, U.cup, x, y + .035 * s, z, .15 * s, .09 * s, .15 * s, IRON); // a cup that closes the bottom and holds the glass
    part(M, U.hex, x, y + .085 * s, z, .155 * s, .03 * s, .155 * s, IRON); // rim round the bottom of the glass
    part(G, U.glass, x, y + .33 * s, z, .17 * s, .5 * s, .17 * s, WHITE); // glass, centre at .33
    for (let k = 0; k < 6; k++) { // corner bars, from the bottom rim to the ring under the roof, leaning out along the corners of the glass
      const a = k * Math.PI / 3, at = (r, h) => v(x + Math.sin(a) * r * s, y + h * s, z + Math.cos(a) * r * s), b = at(.124, .08), t = at(.172, .58), d = t.clone().sub(b);
      M.add(U.box, new T.Matrix4().compose(b.add(t).multiplyScalar(.5), new T.Quaternion().setFromUnitVectors(v(0, 1, 0), d.clone().normalize()), v(.024 * s, d.length(), .024 * s)), IRON);
    }
    part(M, U.hex, x, y + .59 * s, z, .2 * s, .04 * s, .2 * s, IRON); // ring under the roof
    part(M, U.roof, x, y + .73 * s, z, .23 * s, .24 * s, .23 * s, IRON); // pointed roof
    part(M, U.ball, x, y + .89 * s, z, .045 * s, .045 * s, .045 * s, IRON); // small ball on top
  }
  // One old lamp: black iron, a wide stepped foot, a slim pole with two rings, and one lantern (double: two lanterns on arms).
  function post(x, z, double) {
    part(M, U.cyl, x, .05, z, .24, .1, .24, IRON); // foot, in steps
    part(M, U.cyl, x, .14, z, .19, .08, .19, IRON);
    part(M, U.cyl, x, .23, z, .15, .1, .15, IRON);
    part(M, U.frust, x, .42, z, .13, .28, .13, IRON); // base that narrows into the pole (centre .42, from .28 to .56)
    const top = double ? 2.5 : 2.55;
    part(M, U.frust, x, (.56 + top) / 2, z, .07, top - .56, .07, IRON); // the pole, from .56 up to the lantern
    part(M, U.cyl, x, 1, z, .085, .04, .085, IRON); // rings, centres given
    part(M, U.cyl, x, 1.9, z, .08, .04, .08, IRON);
    if (!double) { lantern(x, top, z, 1); return; }
    part(M, U.box, x, top + .005, z, 1, .035, .035, IRON); // arm across, with a lantern at each end
    part(M, U.ball, x, top + .12, z, .05, .05, .05, IRON);
    lantern(x - .5, top, z, .85); lantern(x + .5, top, z, .85);
  }

  // Outdoor lamps: one object per post (for lights and pools) and one per lantern (for the halo).
  const OUT = [], GLOWS = [], POOLS = []; // OUT: lamps for the lights, f = -1 means outside
  const outLamp = (x, y, z, glowAt) => { const L = { x, y, z, f: -1 }; OUT.push(L); POOLS.push(L); for (const g of glowAt) GLOWS.push({ x: g[0], y: g[1], z: g[2], s: g[3] }); };
  for (const { x, z, kind } of gardenSpots(D)) {
    post(x, z, kind === 'd');
    circles.push([x, z, .2]); // each lamp is a small thing you can bump into
    if (kind === 'd') outLamp(x, 2.77, z, [[x - .5, 2.77, z, 1.3], [x + .5, 2.77, z, 1.3]]);
    else outLamp(x, 2.87, z, [[x, 2.87, z, 1.8]]);
  }
  for (const [x, z] of [...PAVEMENT, ...FARM_LAMPS]) { post(x, z, false); circles.push([x, z, .2]); outLamp(x, 2.87, z, [[x, 2.87, z, 1.8]]); }
  for (const [x, z] of MODERN) outLamp(x, 3.6, z, [[x, 3.6, z, 1.5]]); // the modern ones keep their model, only the light is new

  // Lanterns on a chain, in the same style: in the garden house and in the greenhouse. y is the lantern's bottom, top is the ceiling.
  for (const [[x, z], y, s, top, floor, power, wide] of [[D.GAZEBO, 1.98, .82, 2.9, GAZEBO_FLOOR, 3.5, .7], ...[-30, -22].map(z => [[(D.GREENHOUSE.x0 + D.GREENHOUSE.x1) / 2, z], 3.3, .8, 5.7, .07, 6, 1])]) {
    lantern(x, y, z, s); part(M, U.ball, x, y - .03 * s, z, .05 * s, .05 * s, .05 * s, IRON); // a knob under it
    for (let h = y + .98 * s, k = 0; h < top; h += .075, k++) part(M, U.box, x, h, z, k % 2 ? .05 : .018, .085, k % 2 ? .018 : .05, IRON);
    const L = { x, y: y + .33 * s, z, f: -1, floor, power, wide }; OUT.push(L); POOLS.push(L); GLOWS.push({ x, y: L.y, z, s: 1.4 * s });
  }

  for (const [x, z] of [[D.MILL.x - 2.6, D.MILL.z + .8], [D.MILL.x + 2.6, D.MILL.z - .8], [46, -31], [52, -31], [-22.5, -83], [-17.5, -83], [-4, -83.5], [2, -83.5]]) OUT.push({ x, y: z === -83.5 ? 2.5 : 3.3, z, f: -1, power: z === -83.5 ? 5 : 7 }); // light inside the chocolate factory, the café and the barn, which have their own lamps

  const outBody = inPieces(M.build(), new T.MeshLambertMaterial({ vertexColors: true }), 22);
  const glassMat = new T.MeshBasicMaterial({ color: GLASS_DAY.clone() }); // colour changes with the night
  const outGlass = new T.Mesh(G.build(), glassMat);
  scene.add(outBody, outGlass);

  // The soft textures: a pool of light on the ground and a halo around a lantern.
  const tex = glowTexture();
  const poolMat = new T.MeshBasicMaterial({ map: tex, color: WARM, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, fog: false });
  const glowMat = new T.MeshBasicMaterial({ map: tex, color: WARM, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, fog: false });
  const plane = new T.PlaneGeometry(1, 1);
  const outPool = new T.InstancedMesh(plane, poolMat, POOLS.length); outPool.frustumCulled = false;
  const outGlow = new T.InstancedMesh(plane, glowMat, GLOWS.length); outGlow.frustumCulled = false;
  POOLS.forEach((L, i) => outPool.setMatrixAt(i, new T.Matrix4().compose(v(L.x, L.floor || .035, L.z), QFLAT, v(6.8 * (L.wide || 1), 6.8 * (L.wide || 1), 1)))); // 3.4 radius, 3 cm above the ground
  outPool.instanceMatrix.needsUpdate = true;
  scene.add(outPool, outGlow);

  // Shop lamps: one shape, with a colour for each floor. Only the floors near the player are drawn.
  const SM = new Mesher();
  const sput = (geo, x, y, z, sx, sy, sz, c) => SM.add(geo, new T.Matrix4().compose(v(x, y, z), Q0, v(sx, sy, sz)), c);
  sput(U.shade, 0, -.13, 0, 1, 1, 1, WHITE); // shade, its top at the origin
  sput(U.cyl, 0, 0, 0, .1, .02, .1, WHITE); // cap on top
  sput(U.cyl, 0, .44, 0, .008, .88, .008, WHITE); // thin cord up to the ceiling
  const SHOP = []; // f is the floor, 0 to 8, as in world.js
  for (let f = 0; f < NF; f++) for (const [x, z] of SHOP_SPOTS) {
    const yt = f * FH + FH - 1.2; // top of the shade, under the ceiling
    SHOP.push({ x, y: yt - .2, z, f, s: 1.15, low: .5, col: SHOP_COLS[f], body: new T.Matrix4().compose(v(x, yt, z), Q0, v(1, 1, 1)), pool: new T.Matrix4().compose(v(x, f * FH + .04, z), QFLAT, v(4.2, 4.2, 1)) });
  }
  const shopBody = new T.InstancedMesh(SM.build(), new T.MeshLambertMaterial({ vertexColors: true }), SHOP.length); shopBody.frustumCulled = false;
  // The bulbs shine by themselves, so they have no shading: cream by day, bright at night.
  const bulbMat = new T.MeshBasicMaterial({ color: BULB }), BULB_DAY = new T.Color(BULB), BULB_NIGHT = new T.Color('#fff6d8');
  const bulbs = new T.InstancedMesh(new T.SphereGeometry(.085, 14, 10).translate(0, -.2, 0), bulbMat, SHOP.length); bulbs.frustumCulled = false; scene.add(bulbs);
  const shopPoolMat = poolMat.clone(), shopGlowMat = glowMat.clone();
  const shopPool = new T.InstancedMesh(plane, shopPoolMat, SHOP.length); shopPool.frustumCulled = false;
  const shopGlow = new T.InstancedMesh(plane, shopGlowMat, SHOP.length); shopGlow.frustumCulled = false;
  SHOP.forEach((L, i) => shopBody.setColorAt(i, L.col)); // makes the colour list once, so it can be changed later
  scene.add(shopBody, shopPool, shopGlow);

  // The lamps shown now: the floor the player is on and the ones above and below it.
  const shopVis = []; let shownFloor = -1;
  function arrange(pf) {
    if (pf === shownFloor) return;
    shownFloor = pf; shopVis.length = 0;
    for (const L of SHOP) if (Math.abs(L.f - pf) <= 1) shopVis.push(L);
    shopVis.forEach((L, i) => { shopBody.setMatrixAt(i, L.body); bulbs.setMatrixAt(i, L.body); shopBody.setColorAt(i, L.col); shopPool.setMatrixAt(i, L.pool); });
    shopBody.count = bulbs.count = shopPool.count = shopGlow.count = shopVis.length;
    shopBody.instanceMatrix.needsUpdate = bulbs.instanceMatrix.needsUpdate = shopPool.instanceMatrix.needsUpdate = true;
    shopBody.instanceColor.needsUpdate = true;
  }

  // Three real lights. They sit on the three lamps nearest the player: outside the nearest outdoor ones, inside the nearest on the player's floor.
  // A light only moves while it is faded out, so nothing pops.
  const lights = [0, 1, 2].map(() => { const l = new T.PointLight(WARM, 0, 11, 1.2); l.castShadow = false; l.userData = { lamp: null, f: 0 }; scene.add(l); return l; });
  const CANDS = OUT.concat(SHOP); // every lamp a light can sit on
  const top = [], ds = [], needed = [];
  function nearest(want) {
    top.length = 0; ds.length = 0;
    for (const L of CANDS) {
      if (L.f !== want) continue;
      const d = (L.x - P.x) ** 2 + (L.z - P.z) ** 2;
      if (top.length === 3 && d >= ds[2]) continue;
      let k;
      if (top.length < 3) { top.push(L); ds.push(d); k = top.length - 1; } else { top[2] = L; ds[2] = d; k = 2; }
      while (k > 0 && ds[k - 1] > ds[k]) { [top[k - 1], top[k]] = [top[k], top[k - 1]]; [ds[k - 1], ds[k]] = [ds[k], ds[k - 1]]; k--; }
    }
  }

  const shopFloor = () => Math.max(0, Math.min(NF - 1, Math.round(P.y / FH)));
  const turned = new T.Matrix4();
  const billboard = (mesh, list, n) => { // every halo turns to face the camera
    for (let i = 0; i < list.length; i++) { const g = list[i], s = g.s * (n ?? 1); mesh.setMatrixAt(i, turned.compose(v(g.x, g.y, g.z), camera.quaternion, v(s, s, s))); }
    mesh.instanceMatrix.needsUpdate = true;
  };
  // By day the lights are out of the scene, so they cost nothing. The shaders for the night are made ahead of time, or dusk would stutter.
  let lit = null, warm = false;
  const switchLights = on => { if (lit === on) return; lit = on; for (const l of lights) l.visible = on; };
  const warmUp = () => { warm = true; const was = lit; switchLights(true); ctx.renderer.compile(scene, camera); switchLights(was); };
  const updateLights = dt => {
    switchLights(sky.night > .01); if (!warm) warmUp(); if (!lit) return;
    const pf = shopFloor(), want = ctx.inShop() ? pf : -1;
    nearest(want);
    needed.length = 0;
    for (const L of top) { let held = false; for (const l of lights) if (l.userData.lamp === L) held = true; if (!held) needed.push(L); }
    for (const l of lights) {
      const u = l.userData;
      let target = 0;
      if (u.lamp && top.indexOf(u.lamp) >= 0) target = 1;
      else if (u.f <= .02 && needed.length) { u.lamp = needed.shift(); l.position.set(u.lamp.x, u.lamp.y - (u.lamp.low || 0), u.lamp.z); target = 1; }
      const step = dt * 2.5;
      u.f += Math.max(-step, Math.min(step, target - u.f));
      l.intensity = u.f * sky.night * (u.lamp?.low ? 2.8 : u.lamp?.power || 9); // the shop is pale and its ceiling is close, so a strong light would burn it white
    }
  };

  arrange(shopFloor());
  return {
    update(dt) {
      const n = sky.night, lit = n > .01;
      glassMat.color.copy(GLASS_DAY).lerp(GLASS_NIGHT, n); bulbMat.color.copy(BULB_DAY).lerp(BULB_NIGHT, n); shopBody.material.emissive.copy(WARM_C).multiplyScalar(n * .22); // the shades glow a little too
      outPool.visible = outGlow.visible = shopPool.visible = shopGlow.visible = lit;
      arrange(shopFloor());
      if (lit) {
        poolMat.opacity = glowMat.opacity = n * .8;
        shopPoolMat.opacity = n * .5; shopGlowMat.opacity = n * .5;
        billboard(outGlow, GLOWS);
        billboard(shopGlow, shopVis, 1);
      }
      updateLights(dt);
    }
  };
}
