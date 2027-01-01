// The farm right of the garden: cows that give milk, chickens that lay eggs, and cocoa trees that give beans.
// Milk and beans go to the chocolate factory in the windmill; the eggs wait for a bakery. See FEATURES.md.
import * as T from '../vendor/three.js';
import { Mesher } from './mesher.js';
import { treeGeo } from './trees.js';
import { hudRow } from './hudrow.js';
import { sky, seasonal } from './sky.js';
import * as F from './f-farm-data.js';

export const css = `
.farm-row { display: none; align-items: center; gap: 12px; background: rgba(255,255,255,.92); border-radius: 99px; padding: 5px 13px; font: 600 15px Fredoka, "Trebuchet MS", sans-serif; color: #4a2140; box-shadow: 0 2px 6px rgba(0,0,0,.15); }
.farm-row.on { display: flex; }
.farm-row span { display: flex; align-items: center; gap: 4px; }
.farm-row svg { width: 20px; height: 20px; }`;

// The three small pictures, as SVG for the row at the top of the screen.
const ICON = {
  milk: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 2h6v3l2 3v12a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V8l2-3z" fill="#fff" stroke="#5aa6d8" stroke-width="1.6"/><path d="M7.5 12h9v8.5h-9z" fill="#bfe3ff"/></svg>',
  beans: '<svg viewBox="0 0 24 24" aria-hidden="true"><ellipse cx="12" cy="12" rx="6.5" ry="9" transform="rotate(20 12 12)" fill="#8a5a33"/><path d="M9 7c3 3 3 7 6 10" stroke="#f3dfc3" stroke-width="1.6" fill="none"/></svg>',
  eggs: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3c3.6 0 6.5 5 6.5 9.5S16 21 12 21s-6.5-3.3-6.5-8.5S8.4 3 12 3z" fill="#fff7ea" stroke="#d9b98a" stroke-width="1.4"/></svg>'
};

// Shared shapes. Most are unit size and scaled by a matrix.
const SPH = new T.SphereGeometry(1, 10, 7), CYL = new T.CylinderGeometry(1, 1, 1, 7), CONE = new T.ConeGeometry(1, 1, 7);
// Fewer sides for the animals, which are many and in view together: the triangle budget.
const SPH_LO = new T.SphereGeometry(1, 7, 5), SPH_MID = new T.SphereGeometry(1, 8, 6), CYL_LO = new T.CylinderGeometry(1, 1, 1, 6), CONE_LO = new T.ConeGeometry(1, 1, 6);
const V = (x, y, z) => new T.Vector3(x, y, z), UP = V(0, 1, 0), ZAX = V(0, 0, 1), ID = new T.Matrix4();
// Position, size and turn (in radians: x, y, z) in one matrix. Size is the radius for spheres and cylinders.
const mtx = (x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) => new T.Matrix4().compose(V(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), V(sx, sy, sz));
// The same, for a shape that goes from (x, y, z) up to a point, e.g. a branch.
const between = (a, b, r) => { const d = V(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = d.length(), q = new T.Quaternion().setFromUnitVectors(UP, d.clone().normalize()); return new T.Matrix4().compose(V(...a), q, V(r, L, r)); };

// Colours. Pale and warm, like the rest of the game.
const WOOD = '#a56f3c', WOOD_DARK = '#7d5030', WOOD_LIGHT = '#c8925a', SAND = '#ecd6a4', GRASS = '#93cf62', STRAW = '#f0cf6a', TIN = '#dfe7ee', RED = '#c0443a', BLUE = '#7cc9f0', PINK = '#f7a3b3';

// The farm's own ground and things, made once into one mesh (one draw call).
const S = new Mesher();
const box = (x, y, z, w, h, d, c, ry = 0) => S.box(x, y, z, w, h, d, c, ry);
const cyl = (x, y, z, r, h, c, rx = 0, rz = 0) => S.add(CYL, mtx(x, y + h / 2, z, r, h, r, rx, 0, rz), c);
const ball = (x, y, z, rx, ry, rz, c, turn = 0) => S.add(SPH, mtx(x, y, z, rx, ry, rz, 0, turn, 0), c);
// A flat piece from a to b along the ground (or above it), wide w.
function strip(a, b, w, y, c) {
  const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz);
  S.add(new T.BoxGeometry(1, .03, 1), mtx((a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2, L, 1, w, 0, -Math.atan2(dz, dx), 0), c);
}

// A wooden fence along one line from a to b at height base. Posts every 2 m, two rails.
function fence(a, b, base = 0) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L, ry = -Math.atan2(uz, ux), n = Math.round(L / 2);
  for (let i = 0; i <= n; i++) { const t = i / n; box(a[0] + (b[0] - a[0]) * t, base, a[1] + (b[1] - a[1]) * t, .16, 1.3, .16, WOOD); }
  for (const y of [.42, .92]) S.add(new T.BoxGeometry(1, .1, .07), mtx((a[0] + b[0]) / 2, base + y, (a[1] + b[1]) / 2, L, 1, 1, 0, ry, 0), WOOD_LIGHT);
}

// Small text pictures drawn on canvas: a plank sign with one line, and a sub line under it.
function plank(text, sub, w = 512, h = 192) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d');
  g.fillStyle = '#f7e6c6'; g.fillRect(0, 0, w, h); g.strokeStyle = WOOD; g.lineWidth = 16; g.strokeRect(8, 8, w - 16, h - 16);
  g.fillStyle = '#5a3b22'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `600 ${sub ? 96 : 120}px Fredoka, "Trebuchet MS", sans-serif`; g.fillText(text, w / 2, sub ? h * .42 : h / 2);
  if (sub) { g.font = '500 44px Fredoka, "Trebuchet MS", sans-serif'; g.fillText(sub, w / 2, h * .78); }
  return c;
}

// The store board on the barn: three pictures with a number each. Redrawn only when a number changes.
function storeCanvas(f) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#c8925a'; g.fillRect(0, 0, 512, 256); g.fillStyle = '#e7bd85'; g.fillRect(12, 12, 488, 232);
  g.fillStyle = '#5a3b22'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '600 40px Fredoka, "Trebuchet MS", sans-serif'; g.fillText('Farm store', 256, 46);
  const cols = [[96, 'milk', f.milk], [256, 'beans', f.beans], [416, 'eggs', f.eggs]];
  for (const [x, name, n] of cols) {
    g.save(); g.translate(x, 120);
    if (name === 'milk') { g.fillStyle = '#ffffff'; g.beginPath(); g.roundRect(-20, -34, 40, 68, 10); g.fill(); g.fillStyle = '#7cc9f0'; g.fillRect(-16, -2, 32, 32); g.fillStyle = '#e7f4fb'; g.fillRect(-11, -46, 22, 12); }
    if (name === 'beans') { g.rotate(.35); g.fillStyle = '#8a5a33'; g.beginPath(); g.ellipse(0, 0, 22, 34, 0, 0, Math.PI * 2); g.fill(); g.strokeStyle = '#f3dfc3'; g.lineWidth = 5; g.beginPath(); g.moveTo(-12, -20); g.quadraticCurveTo(10, 0, -4, 24); g.stroke(); }
    if (name === 'eggs') { g.fillStyle = '#fff7ea'; g.strokeStyle = '#d9b98a'; g.lineWidth = 4; g.beginPath(); g.ellipse(0, 0, 24, 34, 0, 0, Math.PI * 2); g.fill(); g.stroke(); }
    g.restore();
    g.fillStyle = '#5a3b22'; g.font = '700 64px Fredoka, "Trebuchet MS", sans-serif'; g.fillText(String(n), x, 196);
  }
  return c;
}

// Ribbed cocoa pod, one unit long and wide, so a matrix sets its size. Ribs come from a wobble round the side.
function podGeo() {
  const U = 8, W = 6, pos = [], idx = [];
  for (let v = 0; v <= W; v++) for (let u = 0; u <= U; u++) {
    const th = u / U * Math.PI * 2, t = v / W, p = Math.pow(Math.sin(Math.PI * t), .8);
    const rad = .5 * p * (1 + .09 * Math.cos(5 * th));
    pos.push(rad * Math.cos(th), t - .5, rad * Math.sin(th));
  }
  for (let v = 0; v < W; v++) for (let u = 0; u < U; u++) { const a = v * (U + 1) + u, b = a + U + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}

// A flat leaf for the cocoa trees, long along its own z: a dark diamond with a ridge, 8 triangles.
const LEAF = (() => {
  // points: 0 tip, 1 left, 2 right, 3 base, 4 the ridge on top, 5 the underside
  const P = [0, 0, 1, -1, 0, 0, 1, 0, 0, 0, 0, -1, 0, .9, 0, 0, -.9, 0], I = [4, 0, 1, 4, 1, 3, 4, 3, 2, 4, 2, 0, 5, 1, 0, 5, 3, 1, 5, 2, 3, 5, 0, 2];
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); g.setIndex(I); g.computeVertexNormals(); return g;
})();

// A solid of turning from a profile of [radius, height] pairs, bottom first. Used for the drop of milk (or an egg).
function lathe(pts, seg = 10) {
  const P = [], I = [], n = pts.length;
  for (let j = 0; j <= seg; j++) { const a = j / seg * Math.PI * 2; for (const [r, y] of pts) P.push(r * Math.cos(a), y, r * Math.sin(a)); }
  for (let j = 0; j < seg; j++) for (let i = 0; i < n - 1; i++) { const a = j * n + i, b = (j + 1) * n + i; I.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
// A drop of milk (or an egg) for the floating tokens. Tip up, round at the bottom.
const DROP = lathe([[0, -.14], [.04, -.13], [.08, -.09], [.095, -.01], [.06, .1], [0, .2]]);

// The cows. Each has a body (with legs and spots), a head and a tail, so three parts a cow.
const COW_DATA = [
  { name: 'Bella', base: '#fffaf2', spot: '#2d2825', spots: [[1, .3, .2, .24], [-1, .1, -.3, .2], [.3, 1, -.1, .2], [.5, .2, -.9, .16], [-.2, .3, .95, .14], [-.8, .6, .5, .15]] },
  { name: 'Cookie', base: '#fffaf2', spot: '#c98a4b', spots: [[1, -.1, -.4, .2], [-.9, .3, .3, .26], [.1, .95, .3, .22], [.6, .4, .7, .14], [-.3, .1, -.9, .18]] },
  { name: 'Luna', base: '#fffaf2', spot: '#6d4326', spots: [[.95, .5, -.2, .18], [-1, -.1, .2, .28], [.2, 1, .4, .15], [.4, .3, .95, .13], [-.2, .8, -.7, .17], [.6, -.4, -.7, .12]] },
  { name: 'Mocha', base: '#f3e6d3', spot: '#7b4a2a', spots: [[1, .2, .3, .12], [.9, .5, -.4, .1], [-1, .25, -.3, .12], [-.85, .6, .4, .1], [.1, 1, .1, .12], [.5, 1, -.6, .1], [-.4, .9, -.6, .11], [.3, .3, 1, .1], [-.5, .3, 1, .11]] }
];
const RADII = [.46, .48, .82], BODY_C = [0, 1, 0]; // the body is an ellipsoid with these half sizes, centred here

function cowGeos(d) {
  const B = new Mesher(), H = new Mesher(), Tl = new Mesher(), { base, spot } = d;
  // Body: torso, four legs with hooves, the udder and its teats, and the spots on the torso.
  B.add(SPH_MID, mtx(0, 1, 0, .46, .48, .82), base);
  for (const u of d.spots) { const L = Math.hypot(u[0], u[1], u[2]), k = u.slice(0, 3).map(x => x / L); B.add(SPH_MID, mtx(BODY_C[0] + RADII[0] * k[0], BODY_C[1] + RADII[1] * k[1], BODY_C[2] + RADII[2] * k[2], u[3], u[3] * .7, u[3] * .9), spot); }
  for (const [x, z] of [[.3, .55], [-.3, .55], [.3, -.55], [-.3, -.55]]) { B.add(CYL_LO, mtx(x, .31, z, .1, .62, .1), base); B.add(CYL_LO, mtx(x, .05, z, .115, .1, .115), '#3a2d28'); }
  B.add(SPH_MID, mtx(0, .64, -.32, .2, .14, .2), PINK);
  for (const x of [-.08, .08]) B.add(CYL_LO, mtx(x, .46, -.32, .03, .1, .03), PINK);
  // Head: a big round face with a soft pale muzzle, pink nose, eyes with a shine, ears, and small horns.
  H.add(SPH_MID, mtx(0, -.08, .28, .34, .33, .36), base);
  H.add(SPH_MID, mtx(0, -.1, .27, .3, .3, .3), spot); // patch on the top of the face
  H.add(SPH_MID, mtx(0, -.24, .6, .2, .16, .18), '#f6c3c0');
  H.add(SPH_MID, mtx(0, -.2, .8, .11, .09, .1), '#f48fa8');
  for (const s of [-1, 1]) {
    H.add(SPH_MID, mtx(.17 * s, .06, .46, .065, .065, .05), '#1d1a18');
    H.add(SPH_MID, mtx(.15 * s, .09, .5, .02, .02, .02), '#ffffff');
    H.add(SPH_MID, mtx(.38 * s, .05, .18, .2, .09, .1, 0, 0, -.35 * s), spot);
    H.add(CONE_LO, mtx(.17 * s, .3, .3, .04, .15, .04, 0, 0, .35 * s), '#f3e7cc');
  }
  // Tail: a thin string with a dark tuft at the end, hanging from the rump.
  Tl.add(CYL_LO, mtx(0, -.38, 0, .025, .76, .025), base);
  Tl.add(SPH_MID, mtx(0, -.8, 0, .08, .1, .08), spot);
  return { body: B.build(), head: H.build(), tail: Tl.build() };
}

// Chicken body: white, the colour comes from each hen. Wings and tail are part of it.
function henBodyGeo() {
  const M = new Mesher();
  M.add(SPH_LO, mtx(0, .34, 0, .2, .2, .27), '#ffffff');
  M.add(SPH_LO, mtx(0, .6, .15, .12, .12, .12), '#ffffff');
  for (const s of [-1, 1]) M.add(SPH_LO, mtx(.2 * s, .33, -.02, .04, .14, .17), '#ffffff');
  M.add(CONE_LO, mtx(0, .42, -.27, .12, .18, .1, -.9, 0, 0), '#ffffff');
  return M.build();
}
// Comb, beak, wattle and legs: the same on every hen, so they keep their own colours.
function henTrimGeo() {
  const M = new Mesher();
  M.add(SPH_LO, mtx(0, .73, .14, .03, .06, .05), '#e23b3b');
  M.add(SPH_LO, mtx(0, .6, .26, .03, .05, .03), '#e23b3b');
  M.add(CONE_LO, mtx(0, .6, .28, .05, .1, .05, Math.PI / 2, 0, 0), '#ffb23b');
  for (const s of [-1, 1]) M.add(CYL_LO, mtx(.07 * s, .09, 0, .015, .18, .015), '#f2b33d');
  return M.build();
}

// One cocoa tree: a brown trunk, three branches, and 20 big dark glossy leaves. Pods are their own mesh.
function cocoaGeo() {
  const M = new Mesher();
  M.add(new T.CylinderGeometry(.1, .16, 2.3, 7).translate(0, 1.15, 0), ID, '#7a4f2e');
  M.add(new T.CylinderGeometry(.11, .15, .5, 6).translate(0, .25, 0), ID, '#8d5c38'); // a bark band
  const br = [[0, 2.0, 0, .45, 2.8, .1], [.5, 2.3, .1, .5, 2.9, .05], [-.4, 2.2, .35, -.35, 3.05, .55], [.1, 2.2, -.5, .15, 2.95, -.55]];
  for (const [x0, y0, z0, x1, y1, z1] of br) M.add(new T.CylinderGeometry(.06, .035, 1, 5).translate(0, .5, 0), between([x0, y0, z0], [x1, y1, z1], 1), '#7a4f2e');
  for (let i = 0; i < 28; i++) {
    const a = i * 2.39996, h = .15 + ((i * 37) % 20) / 40, q = Math.sqrt(1 - h * h) * .9, dir = V(Math.cos(a) * q, h * .4 - .05, Math.sin(a) * q).normalize();
    const c = [.12, .3 + ((i * 7) % 5) * .03, .12 + ((i * 13) % 3) * .04]; // three dark greens
    const p = V(dir.x * .6, 2.7 + dir.y * .6, dir.z * .6);
    M.add(LEAF, new T.Matrix4().compose(p, new T.Quaternion().setFromUnitVectors(ZAX, dir), V(.34, .03, .62)), `rgb(${c[0] * 255 | 0},${c[1] * 255 | 0},${c[2] * 255 | 0})`);
  }
  return M.build();
}

export function make(ctx) {
  const { scene, camera, P, D, circles, colliders } = ctx;
  const save = () => ctx.S.extra.farm;

  const inFarm = (x, z) => x > D.FARM.x0 - 1 && x < D.FARM.x1 + 1 && z > D.FARM.z0 - 1 && z < D.FARM.z1 + 1;
  const BARN = { x0: 42.3, x1: 51.7, z0: -34.1, z1: -25.9 }; // the red barn (measured in the game); its door faces the garden (-x)

  // ---------- the ground, the fences, the barn's collider, and the gate ----------
  box(46, 0, -32, 31.6, .02, 36, GRASS);
  strip([30.4, -34], [42, -30], 1.6, .025, SAND);          // sandy path from the gate to the barn door
  for (const [a, b] of [[[30.4, -50], [62, -50]], [[62, -50], [62, -14]], [[62, -14], [30.4, -14]]]) fence(a, b);
  // The west side is the garden's fence, which already has the gate, so it isn't built again.
  colliders.push({ x0: 30.4, x1: 62.2, z0: -50.2, z1: -49.8, y0: 0, y1: 2 }, { x0: 61.8, x1: 62.2, z0: -50, z1: -14, y0: 0, y1: 2 }, { x0: 30.4, x1: 62.2, z0: -14.2, z1: -13.8, y0: 0, y1: 2 });
  colliders.push({ x0: BARN.x0, x1: BARN.x1, z0: BARN.z0, z1: BARN.z1, y0: 0, y1: 9 });
  // Wooden arch over the gate, with two posts, an arc of wood and the Farm sign under it.
  const GZ = -34, GX = 30.62;
  for (const z of [GZ - 2.3, GZ + 2.3]) { box(GX, 0, z, .26, 2.4, .26, WOOD); colliders.push({ x0: GX - .13, x1: GX + .13, z0: z - .13, z1: z + .13, y0: 0, y1: 9 }); }
  S.add(new T.TorusGeometry(2.3, .13, 6, 14, Math.PI), mtx(GX, 2.4, GZ, 1, 1, 1, 0, Math.PI / 2, 0), WOOD_DARK);
  // Tidy things on the farm: hay bales, the water trough, the cart, the milk cans and the scarecrow.
  for (const [x, z, ry] of [[55, -44, .3], [56.7, -44.6, 1.1], [55.8, -42.6, -.2]]) S.add(CYL, mtx(x, .45, z, .45, .9, .45, 0, 0, Math.PI / 2), STRAW);
  box(45.9, 0, -43.5, 1.9, .55, .7, WOOD_LIGHT); box(45.9, .42, -43.5, 1.7, .05, .5, BLUE);
  box(57.4, .5, -31, 1.8, .14, 1.1, WOOD_LIGHT); for (const s of [-1, 1]) S.add(CYL, mtx(57.4 + .08, .42, -31 + s * .62, .36, .1, .36, Math.PI / 2, 0, 0), WOOD_DARK);
  box(56.5, .45, -31, .1, .08, 1.8, WOOD_DARK, 0);
  for (const [x, z] of [[38.9, -26.8], [39.7, -26.2], [40.2, -27.6]]) { cyl(x, 0, z, .22, .6, TIN); cyl(x, .6, z, .15, .05, '#b5c2cc'); }
  box(38.5, 0, -36.5, .09, 2.1, .09, WOOD_DARK); box(37.6, 1.5, -36.5, 1.5, .08, .08, WOOD_DARK); ball(38.5, 1.98, -36.5, .2, .2, .2, STRAW); // scarecrow
  box(37.6, .9, -36.5, .08, .7, .42, '#6aa7d8');
  S.add(CONE, mtx(38.5, 2.3, -36.5, .24, .28, .24), '#a7582e');
  // The hen house with its ramp and its four nests in front.
  box(43.5, 0, -18.5, 2.2, 1.9, 4, WOOD_LIGHT);
  S.add(new T.BoxGeometry(1, .08, 4.6), mtx(42.9, 2.3, -18.5, 1.44, 1, 1, 0, 0, .59), RED); // the two roof sides meet at a ridge
  S.add(new T.BoxGeometry(1, .08, 4.6), mtx(44.1, 2.3, -18.5, 1.44, 1, 1, 0, 0, -.59), RED);
  box(41.8, .1, -18.5, 1.9, .06, .9, WOOD, 0);
  for (const nz of [-21.4, -20.4, -16.6, -15.6]) { box(41.3, 0, nz, .55, .32, .5, WOOD_DARK); box(41.3, .3, nz, .6, .05, .6, WOOD_LIGHT); }
  // Cocoa grove has a sign on the first tree, and the trees at the edges are real trees.
  for (const [x, z, s, kind] of [[59.5, -46, 1.3, 'green'], [61.2, -37, 1.1, 'fresh'], [33.3, -26.5, 1, 'pink']]) { S.add(treeGeo(kind, .35), mtx(x, 0, z, s, s, s, 0, 1.3, 0)); circles.push([x, z, .45 * s]); }
  // The lantern at the barn door, lit at night by the glow sprite.
  box(42.2, 3.2, -30, .2, .3, .2, '#ffd98a');
  colliders.push({ x0: 44.95, x1: 46.85, z0: -43.85, z1: -43.15, y0: 0, y1: 1 }); // the water trough

  const staticMesh = new T.Mesh(S.build(), seasonal(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })));
  staticMesh.castShadow = staticMesh.receiveShadow = true; scene.add(staticMesh);

  // ---------- signs ----------
  const farmSign = new T.Mesh(new T.PlaneGeometry(3.2, .9), new T.MeshBasicMaterial({ map: ctx.canvasTex(plank('Farm')), transparent: true })); // front only: the back would read backwards
  farmSign.position.set(GX + .15, 2.95, GZ); farmSign.rotation.y = -Math.PI / 2; scene.add(farmSign);
  const cocoaSign = new T.Mesh(new T.PlaneGeometry(1.3, .5), new T.MeshBasicMaterial({ map: ctx.canvasTex(plank('Cocoa', '', 512, 192)), transparent: true }));
  cocoaSign.position.set(49.3, 1.35, -23.2); cocoaSign.rotation.y = -Math.PI / 2; scene.add(cocoaSign);
  box(49.3, 0, -23.2, .08, 1.1, .08, WOOD_DARK); // its post, beside the first tree
  const stCanvas = document.createElement('canvas'); stCanvas.width = 512; stCanvas.height = 256;
  const storeTex = ctx.canvasTex(stCanvas);
  const store = new T.Mesh(new T.PlaneGeometry(2.1, 1.05), new T.MeshBasicMaterial({ map: storeTex }));
  store.position.set(BARN.x0 - .05, 2.35, -33); store.rotation.y = -Math.PI / 2; scene.add(store);
  let storeKey = '';
  const drawStore = f => { const k = `${f.milk}|${f.beans}|${f.eggs}`; if (k === storeKey) return; storeKey = k; const c = storeCanvas(f); const g = stCanvas.getContext('2d'); g.clearRect(0, 0, 512, 256); g.drawImage(c, 0, 0); storeTex.needsUpdate = true; };

  // The warm lamp over the barn door: a soft additive glow, seen only at night.
  const glowC = document.createElement('canvas'); glowC.width = glowC.height = 64;
  { const g = glowC.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,220,150,1)'); gr.addColorStop(.4, 'rgba(255,200,120,.4)'); gr.addColorStop(1, 'rgba(255,200,120,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); }
  const lamp = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(glowC), blending: T.AdditiveBlending, transparent: true, depthWrite: false }));
  lamp.position.set(41.7, 3.3, -30); lamp.scale.set(2.6, 2.6, 1); scene.add(lamp);

  // ---------- cows ----------
  const cowMat = seasonal(new T.MeshLambertMaterial({ vertexColors: true }));
  const cows = COW_DATA.map((d, i) => {
    const geo = cowGeos(d), g = new T.Group(), head = new T.Group(), tail = new T.Group();
    const body = new T.Mesh(geo.body, cowMat), hm = new T.Mesh(geo.head, cowMat), tm = new T.Mesh(geo.tail, cowMat);
    head.position.set(0, 1.25, .72); hm.position.set(0, 0, 0); head.add(hm);
    tail.position.set(0, 1.12, -.82); tail.add(tm);
    g.add(body, head, tail); scene.add(g);
    const start = [[36.5, -45.5], [39.5, -43], [42, -46.5], [38, -41.5]][i];
    return { d, i, g, head, tail, x: start[0], z: start[1], yaw: i * 1.7, mode: 'graze', timer: 2 + i, tx: start[0], tz: start[1], hy: 0, hp: .85, nod: 0 };
  });
  const COW_BOX = { x0: 35, x1: 43, z0: -47, z1: -41.3 };

  // ---------- hens, the rooster, eggs ----------
  const HEN_COLORS = ['#ffffff', '#c57a43', '#3b332e', '#ffffff', '#c57a43', '#ffffff', '#3b332e', '#b5562b']; // the last one is the rooster
  const bodyMat = seasonal(new T.MeshLambertMaterial({ vertexColors: true }));
  const hensBody = new T.InstancedMesh(henBodyGeo(), bodyMat, 8), hensTrim = new T.InstancedMesh(henTrimGeo(), bodyMat, 8);
  hensBody.frustumCulled = hensTrim.frustumCulled = false;
  const hens = HEN_COLORS.map((c, i) => { hensBody.setColorAt(i, new T.Color(c)); return { i, x: 36 + (i % 4) * 1.2, z: -20 + Math.floor(i / 4) * 2, tx: 36, tz: -19, h: i, mode: 'walk', timer: i * .4, s: i === 7 ? 1.25 : 1, flutter: 0, rest: [38 + (i % 3) * .55, -20.6 + i * .3] }; });
  hensBody.instanceColor.needsUpdate = true;
  scene.add(hensBody, hensTrim);
  const HEN_BOX = { x0: 34.2, x1: 39.6, z0: -21.8, z1: -15.6 };

  // Milk drops over the cows and eggs in the nests share one mesh of little drops. The tokens count is 8.
  const tokMat = new T.MeshLambertMaterial({ color: '#ffffff', emissive: '#4a4a4a', side: T.DoubleSide });
  const toks = new T.InstancedMesh(DROP, tokMat, 8); toks.frustumCulled = false; scene.add(toks);
  for (let i = 0; i < 8; i++) toks.setColorAt(i, new T.Color(i < 4 ? '#ffffff' : '#fff3dc'));
  toks.instanceColor.needsUpdate = true;
  const NEST = [[41.3, -21.4], [41.3, -20.4], [41.3, -16.6], [41.3, -15.6]];

  // ---------- cocoa trees ----------
  const CACAO = [[51.5, -22], [55.5, -20.5], [59, -23.5], [52, -17.5], [56, -17], [59.5, -18]];
  const cocoaBase = new T.InstancedMesh(cocoaGeo(), new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), CACAO.length);
  const pods = new T.InstancedMesh(podGeo(), new T.MeshLambertMaterial({ color: '#ffffff' }), CACAO.length * 3);
  cocoaBase.frustumCulled = pods.frustumCulled = false;
  const PODS = [[.7, 0], [1.05, 2.1], [1.45, 4.2]]; // height and angle round the trunk
  const tm = new T.Matrix4(), pm = new T.Matrix4();
  CACAO.forEach(([x, z], i) => {
    const s = 1 + (i % 3) * .05;
    tm.compose(V(x, 0, z), new T.Quaternion().setFromAxisAngle(UP, i * 1.1), V(s, s, s));
    cocoaBase.setMatrixAt(i, tm);
    PODS.forEach(([h, a], k) => {
      const dir = V(Math.cos(a), -.35, Math.sin(a)).normalize(), p = V(Math.cos(a) * .27, h, Math.sin(a) * .27);
      pm.compose(p, new T.Quaternion().setFromUnitVectors(UP, dir), V(.2, .38, .2));
      pods.setMatrixAt(i * 3 + k, pm.clone().premultiply(tm));
    });
  });
  cocoaBase.instanceMatrix.needsUpdate = pods.instanceMatrix.needsUpdate = true;
  scene.add(cocoaBase, pods);
  const RIPE = ['#ffb12e', '#ff8a2b', '#ffc94a'], GREEN = ['#7fb257', '#6aa04d', '#8bbf64'];
  let podKey = '';
  const colorPods = f => {
    const k = f.trees.map(x => x <= 0 ? 1 : 0).join(''); if (k === podKey) return; podKey = k;
    CACAO.forEach((_, i) => { for (let j = 0; j < 3; j++) pods.setColorAt(i * 3 + j, new T.Color(f.trees[i] <= 0 ? RIPE[j] : GREEN[j])); });
    pods.instanceColor.needsUpdate = true;
  };
  for (const [x, z] of CACAO) circles.push([x, z, .3]); // trunks are solid

  // ---------- targets ----------
  const cowT = cows.map(c => ({
    at: [c.x, 1.4, c.z], r: 3.2, cone: .45,
    get label() { return F.cowReady(save(), c.i) ? 'Milk' : 'Pet'; },
    get title() { return c.d.name; },
    get sub() { const f = save(); return F.cowReady(f, c.i) ? 'Milk is ready' : `New milk in ${F.mmss(f.cows[c.i])}`; },
    act() {
      const f = save(), r = F.pickMilk(f, c.i);
      if (!r.ok && r.full) { ctx.ui.toast('The store is full. Use some milk first', true); return; }
      if (!r.ok) { // not ready: she says moo (a heart and a happy head, no sound)
        c.nod = 1; ctx.life.burst(c.x, 1.9, c.z, ['#ff8dbb', '#ffffff', '#ffd34d'], 14, .6); return;
      }
      ctx.play('pick'); ctx.life.burst(c.x, 1.8, c.z, ['#ffffff', '#fff6e0'], 18, .6);
      ctx.ui.toast(`You got ${r.gain} milk. Store: ${f.milk}`); ctx.changed();
    }
  }));
  const nestT = NEST.map(([x, z], i) => ({
    at: [x, .4, z], r: 2.6, cone: .5, label: 'Collect', title: 'Nest', sub: 'Fresh eggs',
    act() {
      const f = save(), r = F.collectEggs(f);
      if (!r.ok) { ctx.ui.toast('The store is full of eggs. Use some first', true); return; }
      const n = r.gain; ctx.play('pick'); ctx.life.burst(x, .6, z, ['#ffffff', '#fff3dc'], 16, .5);
      ctx.ui.toast(`You got ${n} ${n === 1 ? 'egg' : 'eggs'}. They wait for your bakery!`); ctx.changed();
    }
  }));
  const cocoaT = CACAO.map(([x, z], i) => ({
    at: [x, 1.2, z], r: 3, cone: .45, label: 'Pick', title: 'Cocoa tree', sub: 'Ripe cocoa pods',
    act() {
      const f = save(), r = F.pickBeans(f, i);
      if (!r.ok && r.full) { ctx.ui.toast('The store is full. Use some beans first', true); return; }
      if (!r.ok) return;
      ctx.play('pick'); ctx.life.burst(x, 1.8, z, ['#ffb12e', '#ff8a2b', '#8a5a33'], 20, .6);
      ctx.ui.toast(`You got ${r.gain} cocoa beans. Store: ${f.beans}`); ctx.changed();
    }
  }));

  // ---------- the top row with the store, and the gate banner ----------
  const rowPill = document.createElement('div'); rowPill.className = 'farm-row';
  rowPill.innerHTML = ['milk', 'beans', 'eggs'].map(k => `<span>${ICON[k]}<b data-k="${k}">0</b></span>`).join('');
  hudRow().append(rowPill);
  let rowKey = '';
  const drawRow = f => {
    const k = `${f.milk}|${f.beans}|${f.eggs}`; if (k === rowKey) return; rowKey = k;
    rowPill.querySelector('[data-k=milk]').textContent = f.milk; rowPill.querySelector('[data-k=beans]').textContent = f.beans; rowPill.querySelector('[data-k=eggs]').textContent = f.eggs;
  };

  // The view frustum, so the animals and the trees are only drawn when they are on screen.
  const fwd = new T.Vector3(), toC = new T.Vector3();
  const seen = (x, y, z, r) => { // is a ball of radius r at (x, y, z) inside the camera's view? A wide cone is enough.
    camera.getWorldDirection(fwd); toC.set(x - camera.position.x, y - camera.position.y, z - camera.position.z);
    const d = toC.length(); if (d < r) return true;
    const half = Math.atan(Math.tan(camera.fov * Math.PI / 360) * Math.sqrt(1 + camera.aspect * camera.aspect)) + Math.asin(Math.min(1, r / d));
    return fwd.angleTo(toC) < half + .05;
  };
  const near = () => Math.hypot(P.x - 46, P.z + 32) < 60 && !ctx.inShop();
  const lerp = (a, b, k) => a + (b - a) * Math.min(1, k);
  const turn = (a, b, k) => { let d = b - a; d = Math.atan2(Math.sin(d), Math.cos(d)); return a + d * Math.min(1, k); };
  const rnd = (a, b) => a + Math.random() * (b - a);
  const tmpQ = new T.Quaternion(), tmpE = new T.Euler(), tmpM = new T.Matrix4(), tmpP = new T.Vector3(), tmpS = new T.Vector3();

  return {
    update(dt, t, playing) {
      const f = save();
      if (!f) return;
      const nearFarm = near(), night = sky.night > .5;
      if (playing) F.tick(f, Math.min(dt, .25)); // a long frame in the background counts as a quarter second
      // the first time through the gate
      if (!f.seen && playing && P.x > D.FARM.x0 + 1 && inFarm(P.x, P.z)) { f.seen = true; ctx.ui.banner('Your farm!', 'Milk and cocoa make chocolate. The factory is in the windmill'); ctx.changed(); }
      const cowsSeen = nearFarm && seen(39.5, .8, -44, 9), hensSeen = nearFarm && seen(39.5, .5, -18.5, 7), cocoaSeen = nearFarm && seen(55.5, 1.6, -19.5, 7), tokSeen = nearFarm && seen(41, 1, -27, 18);
      lamp.visible = nearFarm && night && seen(40.3, 3.3, -30, 3);
      drawStore(f); drawRow(f); colorPods(f);
      rowPill.classList.toggle('on', nearFarm || (playing && Math.hypot(P.x - D.MILL.x, P.z - D.MILL.z) < 14 && !ctx.inShop()));
      store.visible = nearFarm; farmSign.visible = nearFarm; cocoaSign.visible = nearFarm;
      // cows
      for (const c of cows) {
        c.g.visible = cowsSeen;
        const d = Math.hypot(P.x - c.x, P.z - c.z);
        if (cowsSeen) {
          if (night) c.mode = 'rest';
          else if (c.mode === 'walk') {
            const dx = c.tx - c.x, dz = c.tz - c.z, L = Math.hypot(dx, dz);
            if (L < .15) { c.mode = 'graze'; c.timer = rnd(3, 7); }
            else { const s = Math.min(L, .5 * dt); c.x += dx / L * s; c.z += dz / L * s; c.yaw = turn(c.yaw, Math.atan2(dx, dz), 3 * dt); }
          } else if (c.mode === 'graze' || c.mode === 'rest') {
            c.timer -= dt;
            if (c.timer <= 0 && !night && d > 2) { c.mode = 'walk'; c.tx = rnd(COW_BOX.x0, COW_BOX.x1); c.tz = rnd(COW_BOX.z0, COW_BOX.z1); }
            else if (c.timer <= 0 && !night) c.timer = rnd(3, 6);
          }
          c.x = Math.min(COW_BOX.x1, Math.max(COW_BOX.x0, c.x)); c.z = Math.min(COW_BOX.z1, Math.max(COW_BOX.z0, c.z));
          c.g.position.set(c.x, 0, c.z); c.g.rotation.y = c.yaw; cowT[c.i].at[0] = c.x; cowT[c.i].at[2] = c.z;
          // head: up and looking at you when close, down when grazing or resting
          let ty = c.mode === 'rest' || c.mode === 'graze' ? .85 : .05, tyaw = 0;
          if (d < 9 && c.mode !== 'rest') { tyaw = Math.atan2(P.x - c.x, P.z - c.z) - c.yaw; tyaw = Math.atan2(Math.sin(tyaw), Math.cos(tyaw)); ty = .05; }
          if (c.mode === 'rest') ty = 1.05;
          c.hp = lerp(c.hp, ty, 4 * dt); c.hy = lerp(c.hy, Math.max(-1.1, Math.min(1.1, tyaw)), 4 * dt);
          c.nod = Math.max(0, c.nod - dt);
          const nodAmt = c.nod > 0 ? Math.sin(c.nod * 18) * .22 : 0;
          c.head.rotation.set(c.hp + nodAmt, c.hy, 0, 'YXZ');
          c.tail.rotation.set(-.25, 0, Math.sin(t * 2.2 + c.i) * .35);
          // the milk drop above her: only when she is ready, and at her place
          const ready = F.cowReady(f, c.i);
          tmpS.set(ready && cowsSeen ? .9 : 0, ready && cowsSeen ? .9 : 0, ready && cowsSeen ? .9 : 0);
          tmpP.set(c.x, 2.12 + Math.sin(t * 3 + c.i) * .06, c.z);
          tmpM.compose(tmpP, tmpQ.identity(), tmpS); toks.setMatrixAt(c.i, tmpM);
        } else { toks.setMatrixAt(c.i, tmpM.makeScale(0, 0, 0)); }
      }
      // eggs in the nests: a small drop-shaped egg in each nest that has one
      NEST.forEach(([x, z], i) => { const has = f.hens.nests[i] && hensSeen; tmpP.set(x, .42, z); tmpS.set(has ? .75 : 0, has ? .85 : 0, has ? .75 : 0); tmpM.compose(tmpP, tmpQ.identity(), tmpS); toks.setMatrixAt(4 + i, tmpM); });
      toks.instanceMatrix.needsUpdate = true; toks.visible = tokSeen;
      // hens
      hensBody.visible = hensTrim.visible = hensSeen;
      if (hensSeen) for (const h of hens) { // the hens only move while they can be seen
        const dp = Math.hypot(P.x - h.x, P.z - h.z);
        // at night every hen walks to her spot in front of the hen house and stays there; in the morning she goes out again
        if (night && h.mode !== 'rest' && h.mode !== 'walk') { h.mode = 'walk'; h.tx = h.rest[0]; h.tz = h.rest[1]; }
        if (!night && h.mode === 'rest') { h.mode = 'walk'; h.tx = rnd(HEN_BOX.x0, HEN_BOX.x1); h.tz = rnd(HEN_BOX.z0, HEN_BOX.z1); }
        if (h.mode === 'walk') {
          const dx = h.tx - h.x, dz = h.tz - h.z, L = Math.hypot(dx, dz), sp = (dp < 3.5 ? 1.2 : .45) * h.s;
          if (L < .15) { h.mode = night ? 'rest' : 'peck'; h.timer = rnd(1, 3); }
          else { const s = Math.min(L, sp * dt); h.x += dx / L * s; h.z += dz / L * s; h.h = turn(h.h, Math.atan2(dx, dz), 4 * dt); }
        } else if (h.mode === 'peck') {
          h.timer -= dt; if (h.timer <= 0) { h.mode = 'walk'; h.tx = rnd(HEN_BOX.x0, HEN_BOX.x1); h.tz = rnd(HEN_BOX.z0, HEN_BOX.z1); }
        }
        h.x = Math.min(HEN_BOX.x1 + .6, Math.max(HEN_BOX.x0 - .6, h.x)); h.z = Math.min(HEN_BOX.z1 + .4, Math.max(HEN_BOX.z0 - .4, h.z));
        h.flutter = dp < 3.5 ? Math.min(1, h.flutter + dt * 4) : Math.max(0, h.flutter - dt * 2);
        const pitch = h.mode === 'peck' ? .55 + .25 * Math.sin(t * 14 + h.i) : 0, hop = h.flutter > 0 ? Math.abs(Math.sin(t * 16 + h.i)) * .25 * h.flutter : 0;
        tmpP.set(h.x, hop, h.z); tmpQ.setFromEuler(tmpE.set(pitch, h.h, 0, 'YXZ')); tmpS.set(h.s, h.s, h.s);
        tmpM.compose(tmpP, tmpQ, tmpS); hensBody.setMatrixAt(h.i, tmpM); hensTrim.setMatrixAt(h.i, tmpM);
      }
      hensBody.instanceMatrix.needsUpdate = hensTrim.instanceMatrix.needsUpdate = true;
      cocoaBase.visible = pods.visible = cocoaSeen;
    },
    targets() {
      if (!near()) return [];
      const f = save(), out = [];
      for (const c of cowT) out.push(c);
      for (let i = 0; i < NEST.length; i++) if (f.hens.nests[i]) out.push(nestT[i]);
      for (let i = 0; i < CACAO.length; i++) if (F.treeRipe(f, i)) out.push(cocoaT[i]);
      return out;
    },
    goal() { return null; },
    refresh() { drawStore(save()); drawRow(save()); }
  };
}
