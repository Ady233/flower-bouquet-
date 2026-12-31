// The shell that the art gallery and the auction house share: walls, a glass front to the garden, a door to the street,
// a forecourt, and doors that stay shut until you buy the building.
import * as T from '../vendor/three.js';
import { Mesher } from './mesher.js';
import { colliders, circles, sign } from './world.js';
import { crown, leafBall } from './trees.js';
import { seasonal } from './sky.js';

export const Z0 = -6, Z1 = 9, H = 4.5; // front (garden), back (street) and ceiling. Both buildings are 13 wide.
const W = 13, L = Z1 - Z0, CZ = 1.6;
export const within = cx => (x, z) => Math.abs(x - cx) < W / 2 && z > Z0 - .2 && z < Z1 + .2;

// cx = the middle. body, roof and ink = the colours. steps = stones that lead to it through the grass. poster(x, side) paints the two on the street.
export function makeHall(scene, { cx: CX, body, roof, ink, title, offer, cost, steps, poster: art }) {
  const M = new Mesher(), box = (...a) => M.box(...a), solid = (x, z, w, d, y1 = 9, on) => { const c = { x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, y0: 0, y1, ...(on === undefined ? {} : { on }) }; colliders.push(c); return c; };
  const V = (x, y, z) => new T.Vector3(x, y, z), cyl = new T.CylinderGeometry(1, 1, 1, 28), X0 = CX - W / 2, X1 = CX + W / 2;
  const trunk = new T.CylinderGeometry(.055, .085, 1.2, 14).translate(0, .6, 0); // of the little trees
  const glass = new Mesher(), glow = new Mesher(), white = new Mesher(); // white = bright walls, which need no shading
  const disc = (x, y, z, r, c, i) => M.add(cyl, new T.Matrix4().makeRotationX(Math.PI / 2).premultiply(new T.Matrix4().makeScale(r, r * .8, .03)).setPosition(x, y, z + i * .003), c), poster = (px, s) => art({ px, s, box, disc, z: Z1 + .262 });

  // --- outside ---
  for (const x of [X0, X1]) { box(x, 0, CZ - .1, .3, H, L, body); solid(x, CZ - .1, .4, L); }
  for (const s of [-1, 1]) { const w = W / 2 - 1.7, x = CX + s * (1.7 + w / 2); box(x, 0, Z1, w, H, .3, body); solid(x, Z1, w, .4); } box(CX, 3.2, Z1, 3.4, H - 3.2, .3, body); box(CX, H, CZ - .1, W + .3, 4, L + .3, body); box(CX, H + 4, CZ - .1, W + .9, .45, L + .9, roof); box(CX, H - .1, Z0 - .02, W + .5, .5, .5, '#ffffff');
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const x = CX + s * (W / 2 + .16), z = -3.6 + i * 3.5; box(x, 5.7, z, .1, 1.6, 1.5, '#ffffff'); box(x + s * .03, 5.82, z, .1, 1.36, 1.26, '#8fc7ea'); }
  for (let i = 0; i < 4; i++) for (const [z, s] of [[Z0 - .16, -1], [Z1 + .16, 1]]) { const x = CX - 4.8 + i * 3.2; box(x, 6.3, z, 1.5, 1.5, .1, '#ffffff'); box(x, 6.42, z + s * .03, 1.26, 1.26, .1, '#8fc7ea'); }
  // the street side: posters, planters, a canopy and the same wide way in
  for (const s of [-1, 1]) {
    box(CX + s * 1.78, 0, Z1 + .02, .2, 3.3, .42, ink); const px = CX + s * 4.3; box(px, .95, Z1 + .18, 2.5, 2.1, .08, ink); box(px, 1.03, Z1 + .23, 2.34, 1.94, .04, '#fbf8f4');
    poster(px, s);
    const bx = CX + s * 2.75; box(bx, 0, Z1 + .75, .8, .55, .8, '#ffffff'); box(bx, .53, Z1 + .75, .68, .05, .68, '#6b4630'); M.at(crown('green'), bx, .95, Z1 + .75, null, s, V(.46, .46, .46)); solid(bx, Z1 + .75, .8, .8, 1.4);
    glow.at(new T.SphereGeometry(.13, 12, 8), CX + s * 1.78, 2.75, Z1 + .34, '#fff2c9');
  }
  box(CX, 3.2, Z1 + .75, 4.4, .16, 1.6, ink); box(CX, 3.36, Z1 + .75, 4.4, .05, 1.6, '#ffffff'); box(CX, 0, Z1 + 1.1, 3.2, .025, 1.9, '#dcd8e2');
  const name2 = sign(title, 4.6, .95, ink, '#ffffff'); name2.position.set(CX, 4.32, Z1 + .3); scene.add(name2);
  // glass front with slim frames, and a wide way in
  for (const s of [-1, 1]) {
    const a = 1.7, b = W / 2, mid = CX + s * (a + b) / 2, w = b - a; box(mid, 0, Z0, w, .22, .24, '#ffffff'); box(mid, H - .32, Z0, w, .24, .24, '#ffffff'); glass.box(mid, .22, Z0, w, H - .5, .04, '#cdeeff'); solid(mid, Z0, w, .3);
    for (let i = 0; i <= 3; i++) box(CX + s * (a + w * i / 3), 0, Z0, i ? .09 : .2, H, i ? .16 : .34, i ? '#ffffff' : ink);
    // a tree in a white planter, and a hedge along the forecourt
    const px = CX + s * 4.1; box(px, 0, Z0 - 1.5, 1.15, .62, 1.15, '#ffffff'); box(px, .6, Z0 - 1.5, 1, .05, 1, '#6b4630'); M.at(trunk, px, .6, Z0 - 1.5, '#8a5a3b'); M.at(crown(s > 0 ? 'pink' : 'fresh'), px, 2.2, Z0 - 1.5, null, s, V(.74, .74, .74)); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; M.at(leafBall('green'), px + Math.cos(a) * .36, .67, Z0 - 1.5 + Math.sin(a) * .36, null, i, V(.13, .11, .13)); } circles.push([px, Z0 - 1.5, .75]);
    const hx = CX + s * (W / 2 - .2); box(hx, 0, -8.35, .7, 1.5, 4.5, '#4c9a4a'); box(hx, 1.5, -8.35, .55, .18, 4.4, '#6cc05a'); solid(hx, -8.35, .8, 4.9);
  }
  box(CX, 3.15, Z0 - .55, 4.4, .16, 1.5, ink); box(CX, 3.31, Z0 - .55, 4.4, .05, 1.5, '#ffffff'); // canopy
  const name = sign(title, 4.6, .95, ink, '#ffffff'); name.position.set(CX, 4.22, Z0 - .34); name.rotation.y = Math.PI; scene.add(name);
  for (let i = 0; i < 7; i++) for (let k = 0; k < 3; k++) box(CX - 5.4 + i * 1.8, 0, -10 + k * 1.62, 1.72, .018, 1.54, (i + k) % 2 ? '#e9e6ec' : '#dcd8e2'); // forecourt
  box(CX, 0, -10.8, 4.2, .02, 1.4, '#dcd8e2'); for (const s of [-1, 1]) { box(CX + s * 2.35, 0, -10.8, .5, 2.2, .95, '#ffffff'); box(CX + s * 2.35, 2.2, -10.8, .64, .12, 1.09, ink); glow.at(new T.SphereGeometry(.17, 12, 8), CX + s * 2.35, 2.5, -10.8, '#fff2c9'); solid(CX + s * 2.35, -10.8, .5, .95); }
  steps.forEach(([x, z], i) => M.at(cyl, x, .03, z, i % 2 ? '#e4d9c6' : '#d6c8b2', i, V(.7, .05, .5)));

  // --- closed until you buy it ---
  const shut = new T.Group(), sm = new Mesher(); for (const s of [-1, 1]) { sm.box(s * .8, .05, 0, 1.56, 3, .06, '#a9d3ea'); for (const q of [.04, 1.56]) sm.box(s * q, 0, 0, .08, 3.1, .1, ink); sm.box(s * .16, 1, -.09, .05, .7, .06, '#f2c14e'); }
  shut.add(new T.Mesh(sm.build(), new T.MeshLambertMaterial({ vertexColors: true }))); const price = sign(offer, 2.7, 1.1, '#ffd34d', '#4a2140', `$${cost.toLocaleString('en-US')}`); price.position.set(0, 2.05, -.14); price.rotation.y = Math.PI; shut.add(price); shut.position.set(CX, 0, Z0); const shut2 = shut.clone(); shut2.rotation.y = Math.PI; shut2.position.z = Z1; scene.add(shut, shut2);
  const locks = [solid(CX, Z0, 3.5, .3, 9, true), solid(CX, Z1, 3.5, .3, 9, true)];

  const parts = [];
  return {
    M, box, solid, glass, glow, white, V, cyl, X0, X1, L, W, CZ, DOORS: [[CX, 1.6, Z0], [CX, 1.6, Z1]],
    setOpen(open) { shut.visible = shut2.visible = !open; for (const l of locks) l.on = !open; },
    // Not drawn while you're in the shop, where you can't see it.
    show(on) { if (parts[0].visible !== on) for (const o of parts) o.visible = on; },
    // Turns everything that was collected into a few meshes.
    build() {
      const mesh = new T.Mesh(M.build(), seasonal(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide, shadowSide: T.BackSide }))); // both sides, for the leaves
      mesh.castShadow = mesh.receiveShadow = true; const plain = new T.Mesh(white.build(), new T.MeshBasicMaterial({ vertexColors: true })); scene.add(mesh, plain); parts.push(mesh, plain, name, name2);
      const lamps = new T.Mesh(glow.build(), new T.MeshBasicMaterial({ vertexColors: true, fog: false })), panes = new T.Mesh(glass.build(), new T.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: .22, depthWrite: false })); scene.add(lamps, panes); parts.push(lamps, panes);
    }
  };
}
// A soft beam of light from a lamp at a down to b. Add them to one mesher and draw it with beamMat.
const cone = new T.CylinderGeometry(.09, .55, 1, 24, 1, true); { const P = cone.attributes.position, c = []; for (let i = 0; i < P.count; i++) { const v = P.getY(i) > 0 ? 1 : 0; c.push(v, v * .95, v * .78); } cone.setAttribute('color', new T.BufferAttribute(new Float32Array(c), 3)); } // fades out on the way down
export function addBeam(to, a, b, k = 1) { const d = a.clone().sub(b), len = d.length(); to.add(cone, new T.Matrix4().compose(a.clone().add(b).multiplyScalar(.5), new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()), new T.Vector3(k, len, k))); }
export const beamMat = new T.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: .15, depthWrite: false, blending: T.AdditiveBlending, fog: false });
