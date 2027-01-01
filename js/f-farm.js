// The farm right of the garden: cows that give milk, chickens that lay eggs, and cocoa trees that give beans.
// Milk and beans go to the chocolate factory in the windmill; the eggs wait for a bakery. See FEATURES.md.
import * as T from '../vendor/three.js';
import { Mesher } from './mesher.js';
import { crown, treeGeo } from './trees.js';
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

// Shapes made once. Most are unit size and are scaled by a matrix.
const SPH = new T.SphereGeometry(1, 10, 7), CYL = new T.CylinderGeometry(1, 1, 1, 7), CONE = new T.ConeGeometry(1, 1, 7);
// Fewer sides for small and many things, to keep the triangle count down.
const SPH_LO = new T.SphereGeometry(1, 6, 4), SPH_MID = new T.SphereGeometry(1, 8, 6), CYL_LO = new T.CylinderGeometry(1, 1, 1, 6), CONE_LO = new T.ConeGeometry(1, 1, 6);
const V = (x, y, z) => new T.Vector3(x, y, z), UP = V(0, 1, 0), ID = new T.Matrix4();
// Position, size and turn (radians, x then y then z) in one matrix. Size is the radius for spheres and cylinders.
const mtx = (x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) => new T.Matrix4().compose(V(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), V(sx, sy, sz));
// A shape from point a up to point b, radius r (the unit-height geometry is stretched along the line).
const between = (a, b, r) => { const d = V(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = d.length(), q = new T.Quaternion().setFromUnitVectors(UP, d.clone().normalize()); return new T.Matrix4().compose(V(...a), q, V(r, L, r)); };
// A deterministic "random" number from 0 to 1, so the farm looks the same every time.
const rnd = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

// Colours. Pale and warm, like the rest of the game.
const WOOD = '#a56f3c', WOOD_DARK = '#7d5030', WOOD_LIGHT = '#c8925a', SAND = '#ecd6a4', SAND_DARK = '#dcc38c', GRASS = '#93cf62', STRAW = '#f0cf6a', STRAW_DEEP = '#e2b44a', TIN = '#dfe7ee', RED = '#c0443a', BLUE = '#7cc9f0', PINK = '#f7a3b3', WHITE = '#fbf7ef', ORANGE = '#f08a24';
const PLANK = ['#b0774a', '#a56b3f', '#bb8252', '#9c6438', '#b77d4c'];
const BARN_RED = ['#b0413a', '#9f3a33', '#bb4a40', '#a2372f', '#b54a3f'], ROOF = '#4a4f57';
const GREENS = ['#86c65a', '#a3d96e', '#7fbf52', '#b4e07a', '#98cc62'];

// A solid of turning from a profile of [radius, height] pairs, bottom first. Used for the eggs, the milk drop and the cow legs.
function lathe(pts, seg = 8) {
  const P = [], I = [], n = pts.length;
  for (let j = 0; j <= seg; j++) { const a = j / seg * Math.PI * 2; for (const [r, y] of pts) P.push(r * Math.cos(a), y, r * Math.sin(a)); }
  for (let j = 0; j < seg; j++) for (let i = 0; i < n - 1; i++) { const a = j * n + i, b = (j + 1) * n + i; I.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
// An egg, one unit long (bottom at -0.5): a little wider at the bottom than the top.
const EGG = lathe(Array.from({ length: 9 }, (_, k) => { const t = k / 8; return [.5 * Math.pow(Math.sin(Math.PI * t), .7) * (1 + .14 * (1 - t)), t - .5]; }), 8);
// A drop of milk for the floating tokens. Tip up.
const DROP = lathe([[0, -.14], [.04, -.13], [.08, -.09], [.095, -.01], [.06, .1], [0, .2]], 8);
// A cow's leg: thick at the top where it flows into the belly, a knee, slimmer below, closed at both ends.
const LEG = lathe([[0, .08], [.085, .08], [.07, .2], [.062, .3], [.08, .4], [.12, .52], [.2, .7], [.19, .8], [0, .82]], 7);

// The path from the gate to the barn door, as points. Its edges are soft: two strips, and little stones.
const PATH = [[30.4, -34], [33.2, -33.3], [36.4, -32.4], [39.2, -31.5], [42, -31]];
// The barn the cows live in, and the rooms of it. The door is on the garden side (x 42), and the aisle runs from the door.
const BX0 = 42, BX1 = 56, BZ0 = -37, BZ1 = -25, BZC = -31, DOOR = [-33.2, -28.8], BWALL = 4;
const BARN_R = { x0: BX0 - .2, x1: BX1 + .2, z0: BZ0 - .2, z1: BZ1 + .2 };
const HOUSE = { x0: 40.6, x1: 45.2, z0: -22.4, z1: -15.6 }; // the hen house with its nests and ramp
const inRect = (r, x, z, m) => x > r.x0 - m && x < r.x1 + m && z > r.z0 - m && z < r.z1 + m;
const distPath = (x, z) => { let best = 99; for (let i = 0; i < PATH.length - 1; i++) { const [ax, az] = PATH[i], [bx, bz] = PATH[i + 1]; const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t)); } return best; };

// Things on the farm that a small thing must not be placed on: [x, z, radius] circles and the rectangles above.
const BLOCK = [];
const CYL_BASE = new T.CylinderGeometry(1, 1, 1, 6).translate(0, .5, 0); // a unit cylinder that starts at its point, for things that go from a to b
const free = (x, z, m = .3) => x > 30.8 && x < 61.6 && z > -49.5 && z < -14.6 && distPath(x, z) > 1.1 + m && !inRect(BARN_R, x, z, m) && !inRect(HOUSE, x, z, m) && !inRect({ x0: 44.9, x1: 46.9, z0: -43.9, z1: -43.1 }, x, z, m) && !inRect({ x0: 50.6, x1: 54.4, z0: -44.6, z1: -41.2 }, x, z, m) && BLOCK.every(([a, b, r]) => Math.hypot(a - x, b - z) > r + m);

// The farm's own ground, fences, barn and props: made once, as one mesh (one draw call).
const S = new Mesher();
const box = (x, y, z, w, h, d, c, ry = 0) => S.box(x, y, z, w, h, d, c, ry);
const cyl = (x, y, z, r, h, c, rx = 0, rz = 0) => S.add(CYL, mtx(x, y + h / 2, z, r, h, r, rx, 0, rz), c);
const ball = (x, y, z, rx, ry, rz, c, turn = 0) => S.add(SPH, mtx(x, y, z, rx, ry, rz, 0, turn, 0), c);
const bl = (x, y, z, rx, ry, rz, c) => S.add(SPH_LO, mtx(x, y, z, rx, ry, rz), c);
// A flat piece from a to b along the ground (or above it), w wide. Longer by a little, so the pieces overlap at the joints.
function strip(a, b, w, y, c) {
  const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) + .3;
  S.add(new T.BoxGeometry(1, .03, 1), mtx((a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2, L, 1, w, 0, -Math.atan2(dz, dx), 0), c);
}
// A wooden fence along one line from a to b. Posts every 2 m, two rails.
function fence(a, b) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L, ry = -Math.atan2(uz, ux), n = Math.round(L / 2);
  for (let i = 0; i <= n; i++) { const t = i / n; box(a[0] + (b[0] - a[0]) * t, 0, a[1] + (b[1] - a[1]) * t, .16, 1.3, .16, WOOD); }
  for (const y of [.42, .92]) S.add(new T.BoxGeometry(1, .1, .07), mtx((a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2, L, 1, 1, 0, ry, 0), WOOD_LIGHT);
}
// A flat triangle, seen from both sides (the static material is double-sided).
const tri = (a, b, c, col) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array([...a, ...b, ...c]), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1]), 3)); g.setIndex([0, 1, 2]); S.add(g, ID, col); };

// ---- ground: soft patches of greens, the path with soft edges, and mud by the trough
box(46, 0, -32, 31.6, .02, 36, GRASS);
for (let i = 0; i < 24; i++) {
  const x = 31.5 + rnd(i * 3) * 29, z = -48.5 + rnd(i * 3 + 1) * 33, w = 2 + rnd(i * 3 + 2) * 2.5, d = 1.6 + rnd(i * 7) * 2.2;
  if (distPath(x, z) > 1.6 && !inRect(BARN_R, x, z, .4) && Math.hypot(x - 57.5, z + 40.5) > 4.5) S.add(new T.CylinderGeometry(1, 1, 1, 14), mtx(x, .024 + i * .0006, z, w * .62, .008, d * .62), GREENS[i % GREENS.length]);
}
for (let i = 0; i < PATH.length - 1; i++) { strip(PATH[i], PATH[i + 1], 2.3, .018, SAND_DARK); strip(PATH[i], PATH[i + 1], 1.6, .026, i % 2 ? SAND : '#f0dca9'); }
for (let i = 0; i < 16; i++) { // stones along the path, a little off the middle
  const t = i / 15 * (PATH.length - 1), k = Math.min(PATH.length - 2, Math.floor(t)), f = t - k, [ax, az] = PATH[k], [bx, bz] = PATH[k + 1];
  const x = ax + (bx - ax) * f, z = az + (bz - az) * f, side = i % 2 ? 1.15 : -1.15, nx = -(bz - az), nz = bx - ax, nl = Math.hypot(nx, nz);
  bl(x + nx / nl * side, .03, z + nz / nl * side, .2 + rnd(i) * .1, .07, .16, i % 3 ? '#b9b3a7' : '#cfc8bb');
}
box(46.6, .026, -44.8, 2.2, .01, 1.6, '#7a5a3b'); box(44.9, .027, -45.1, 1.5, .01, 1.2, '#8b6a45'); // mud by the trough

// ---- fences and the gate arch
for (const [a, b] of [[[30.4, -50], [62, -50]], [[62, -50], [62, -14]], [[62, -14], [30.4, -14]]]) fence(a, b);
const GZ = -34, GX = 30.62;
for (const z of [GZ - 2.3, GZ + 2.3]) box(GX, 0, z, .26, 2.4, .26, WOOD);
S.add(new T.TorusGeometry(2.3, .13, 6, 14, Math.PI), mtx(GX, 2.4, GZ, 1, 1, 1, 0, Math.PI / 2, 0), WOOD_DARK);

// ---- the barn. Walls of red planks with windows, a gambrel roof, the two doors folded back, a round window over the door,
// and inside: an aisle, four stalls with fences, troughs, hay, a ladder, a fork, milk cans and a lantern on the ridge.
const barnColliders = [];
const STALLS = [
  { x: 46.25, fz: -33.6, sz: -35.3, yaw: 0, name: 'Bella' }, { x: 50.75, fz: -33.6, sz: -35.3, yaw: 0, name: 'Cookie' },
  { x: 46.25, fz: -28.4, sz: -26.7, yaw: Math.PI, name: 'Luna' }, { x: 50.75, fz: -28.4, sz: -26.7, yaw: Math.PI, name: 'Mocha' }
];
function barnShell() {
  for (let x = BX0 + .14; x < BX1; x += .28) { // the long walls (north and south) and the back wall
    box(x, 0, BZ0 - .025, .26, BWALL, .05, BARN_RED[Math.floor(rnd(x * 31) * 5)]);
    box(x, 0, BZ1 + .025, .26, BWALL, .05, BARN_RED[Math.floor(rnd(x * 17 + 3) * 5)]);
  }
  // The two ends go all the way up under the roof. Above the door the front one starts at 3.2.
  const roofY = z => { const d = Math.min(z - BZ0, BZ1 - z); return d < 2.6 ? 4 + (d + .4) * 1.9 / 3 : 5.9 + (d - 2.6) * 1.6 / (BZC - BZ0 - 2.6); };
  for (let k = 0; k < 43; k++) {
    const z = BZ0 + .14 + k * (BZ1 - BZ0 - .28) / 42, top = roofY(z) - .02, low = z > DOOR[0] && z < DOOR[1] ? 3.2 : 0;
    box(BX0 - .025, low, z, .05, top - low, .284, BARN_RED[Math.floor(rnd(z * 40) * 5)]); box(BX1 + .025, 0, z, .05, top, .284, BARN_RED[Math.floor(rnd(z * 23) * 5)]);
  }
  // a thin dark board behind the planks, so no light comes through between them
  const DARK = '#7d2a25'; for (const z of [BZ0 + .012, BZ1 - .012]) box((BX0 + BX1) / 2, 0, z, BX1 - BX0, BWALL, .02, DARK);
  for (const [x, a, b] of [[BX1 - .012, BZ0, BZ1], [BX0 + .012, BZ0, DOOR[0]], [BX0 + .012, DOOR[1], BZ1]]) box(x, 0, (a + b) / 2, .02, BWALL, b - a, DARK);
  for (const x of [BX0 + .012, BX1 - .012]) for (let k = 0; k < 12; k++) { const z = BZ0 + .5 + k, top = Math.min(roofY(z - .49), roofY(z + .49)); if (top > 4.1) box(x, 4, z, .02, top - 4, 1, DARK); }
  // White frames: the corners, along the roof's edge, across the front, round the door, and a big cross on the back.
  const beam = (x, [z0, y0], [z1, y1], w = .2) => S.add(new T.BoxGeometry(1, 1, 1), mtx(x, (y0 + y1) / 2, (z0 + z1) / 2, .07, w, Math.hypot(z1 - z0, y1 - y0) + w * .5, -Math.atan2(y1 - y0, z1 - z0)), WHITE);
  for (const x of [BX0 - .08, BX1 + .08]) {
    for (const z of [BZ0 + .1, BZ1 - .1]) beam(x, [z, 0], [z, 4.05]);
    const E = [[BZ0 - .05, 4.02], [BZ0 + 2.6, 5.72], [BZC, 7.3], [BZ1 - 2.6, 5.72], [BZ1 + .05, 4.02]]; for (let k = 0; k < 4; k++) beam(x, E[k], E[k + 1]);
    beam(x, [BZ0, 4], [BZ1, 4]);
  }
  for (const z of DOOR) beam(BX0 - .09, [z, 0], [z, 3.3]); beam(BX0 - .09, [DOOR[0], 3.3], [DOOR[1], 3.3]);
  for (const s of [-1, 1]) { beam(BX1 + .09, [BZC + 2.2 * s, .2], [BZC - 2.2 * s, 3.8]); beam(BX1 + .09, [BZC + 2.2 * s, 0], [BZC + 2.2 * s, 4]); }
  for (const [x, z] of [[BX0, BZ0], [BX0, BZ1], [BX1, BZ0], [BX1, BZ1]]) box(x, 0, z + (z < BZC ? -.06 : .06), .24, 4, .07, WHITE); // the corners seen from the sides
  for (const x of [45.2, 50.8]) for (const [z, s] of [[BZ0, -1], [BZ1, 1]]) { // windows in the long walls
    const zf = z + s * .08;
    box(x, 1.85, zf, 1.4, 1.3, .04, WHITE); box(x, 1.95, zf + s * .02, 1.1, 1.0, .02, '#9fd0ea');
    box(x, 2.42, zf + s * .03, 1.1, .06, .02, WHITE); box(x, 1.95, zf + s * .03, .06, 1.0, .02, WHITE);
  }
  // the two doors, folded back flat against the front wall at each side of the opening, each in a white frame with a cross
  for (const zc of [DOOR[0] - 1.05, DOOR[1] + 1.05]) {
    const a = zc - .85, b = zc + .85, x = BX0 - .2; box(BX0 - .14, 0, zc, .06, 3.1, 1.8, BARN_RED[2]);
    beam(x, [a, .05], [a, 3.05], .16); beam(x, [b, .05], [b, 3.05], .16); beam(x, [a, .1], [b, .1], .16); beam(x, [a, 3], [b, 3], .16); beam(x, [a, .1], [b, 3], .14); beam(x, [b, .1], [a, 3], .14);
  }
  // the round window above the door, with a hay bale in it
  S.add(new T.TorusGeometry(.5, .07, 6, 14), mtx(BX0 - .1, 5.4, BZC, 1.3, 1.3, 1.3, 0, Math.PI / 2, 0), WHITE);
  S.add(CYL, mtx(BX0 - .08, 5.4, BZC, .6, .04, .6, 0, 0, Math.PI / 2), STRAW);
  // the gambrel roof: a steep lower slope and a flatter upper one, on both sides
  const RP = [[BZ0 - .4, 4.0], [BZ0 + 2.6, 5.9], [BZC, 7.5]];
  for (const mir of [false, true]) for (let i = 0; i < 2; i++) {
    const a = RP[i], b = RP[i + 1], z0 = mir ? 2 * BZC - a[0] : a[0], z1 = mir ? 2 * BZC - b[0] : b[0];
    const dz = z1 - z0, dy = b[1] - a[1], L = Math.hypot(dz, dy), phi = Math.atan2(dz, dy);
    S.add(new T.BoxGeometry(1, 1, 1), mtx((BX0 + BX1) / 2, (a[1] + b[1]) / 2, (z0 + z1) / 2, BX1 - BX0 + .6, L + .1, .14, phi, 0, 0), ROOF);
  }
  // the barn's straw outside the door, and the things along its walls
  for (let i = 0; i < 12; i++) box(39.8 + rnd(i) * 2.1, .02, -36.6 + rnd(i + 20) * .9, .42, .05, .16, STRAW, rnd(i + 5) * 3);
}
function railRun(x0, x1, z) { // a fence along x from x0 to x1 at z: posts and two rails, solid
  for (let x = x0; x <= x1 + .01; x += 1) box(x, 0, z, .1, 1.0, .1, WOOD);
  box((x0 + x1) / 2, .3, z, x1 - x0, .07, .06, WOOD_LIGHT); box((x0 + x1) / 2, .75, z, x1 - x0, .07, .06, WOOD_LIGHT);
  barnColliders.push({ x0, x1, z0: z - .07, z1: z + .07, y0: 0, y1: 1.2 });
}
function railCol(x, z0, z1) { // the same fence going along z, for the stall dividers
  for (let z = z0; z <= z1 + .01; z += 1) box(x, 0, z, .1, 1.0, .1, WOOD);
  box(x, .3, (z0 + z1) / 2, .06, .07, z1 - z0, WOOD_LIGHT); box(x, .75, (z0 + z1) / 2, .06, .07, z1 - z0, WOOD_LIGHT);
  barnColliders.push({ x0: x - .07, x1: x + .07, z0, z1, y0: 0, y1: 1.2 });
}
function barnInside() {
  box((BX0 + BX1) / 2, 0, BZC, BX1 - BX0, .04, BZ1 - BZ0, '#d8b27a'); // the wooden floor
  box((BX0 + BX1) / 2, .04, BZC, BX1 - BX0 - .4, .02, 5.2, '#efd27a'); // straw in the aisle
  for (const x of [43.5, 47.5, 52.5, 55]) box(x, 3.9, BZC, .22, .3, BZ1 - BZ0, WOOD_DARK); // tie beams
  box((BX0 + BX1) / 2, 7.25, BZC, BX1 - BX0, .25, .25, WOOD_DARK); // the ridge beam
  for (const s of STALLS) {
    const wallZ = s.fz < BZC ? BZ0 : BZ1, x0 = s.x - 2.25, x1 = s.x + 2.25;
    box(s.x, .04, (s.fz + wallZ) / 2, x1 - x0 - .2, .16, Math.abs(s.fz - wallZ) - .15, STRAW_DEEP); // deep golden straw
    const gap = [s.x - .7, s.x + .7];
    railRun(x0, gap[0], s.fz); railRun(gap[1], x1, s.fz); // the front, with the gate open in the middle
    const tz = s.fz + (s.fz < BZC ? -.35 : .35); // the trough, just inside the fence
    box(s.x, 0, tz, 2.0, .4, .4, WOOD); box(s.x, .4, tz, 1.9, .08, .3, STRAW); // with hay in it
    cyl(s.x + 1.3, 0, tz, .16, .3, TIN); // the water bucket
    box(s.x, 0, s.fz, .06, 1.0, .06, WOOD_DARK); // a post above the gate
  }
  for (const x of [44, 48.5, 53]) { railCol(x, BZ0, -33.6); railCol(x, -28.4, BZ1); } // the dividers between the stalls, on each side of the aisle
  // hay bales stacked at the back
  for (const z of [-35.6, -33.8, -32, -30.2, -28.4, -26.6]) box(55, 0, z, 1.1, .6, .85, STRAW);
  for (const z of [-34.7, -32.9, -31.1, -29.3, -27.5]) box(55, .6, z, 1.1, .6, .85, STRAW_DEEP);
  // a ladder leaning on the bales, a hay fork on the floor, two milk cans, a lantern from the ridge
  for (const z of [-36.2, -35.8]) S.add(CYL_BASE, between([53.9, .05, z], [55.7, 3.3, z], .035), WOOD_DARK);
  for (let k = 1; k < 9; k++) box(53.9 + (55.7 - 53.9) * k / 9, .3 + k * .35, -36.0, .5, .05, .05, WOOD_LIGHT);
  S.add(CYL_BASE, between([51.6, .08, -31.9], [54.0, .08, -31.9], .03), WOOD_DARK);
  for (const dz of [-.08, 0, .08]) box(54.25, .0, -31.9 + dz, .05, .02, .05, WOOD_DARK), S.add(CYL_LO, mtx(54.1, .25, -31.9 + dz, .01, .5, .01, 0, 0, .5), WOOD_DARK);
  for (const [x, z] of [[42.9, -26.7], [43.5, -26.4]]) { cyl(x, 0, z, .17, .5, TIN); cyl(x, .5, z, .12, .04, '#b5c2cc'); }
  S.add(CYL_LO, mtx(49, 6.1, BZC, .012, 2.4, .012), WOOD_DARK); // the rope of the lantern, from the ridge
  box(49, 4.35, BZC, .3, .45, .3, '#fff0b8'); S.add(CONE_LO, mtx(49, 4.95, BZC, .26, .18, .26), WOOD_DARK);
  // the barn's walls for walking: the aisle and the door stay free
  barnColliders.push({ x0: BX1 - .1, x1: BX1 + .05, z0: BZ0, z1: BZ1, y0: 0, y1: 9 }, { x0: BX0 - .1, x1: BX0 + .05, z0: BZ0, z1: DOOR[0], y0: 0, y1: 9 }, { x0: BX0 - .1, x1: BX0 + .05, z0: DOOR[1], z1: BZ1, y0: 0, y1: 9 });
  barnColliders.push({ x0: BX0, x1: BX1, z0: BZ0 - .1, z1: BZ0 + .05, y0: 0, y1: 9 }, { x0: BX0, x1: BX1, z0: BZ1 - .05, z1: BZ1 + .1, y0: 0, y1: 9 });
}
barnShell(); barnInside();

// ---- life: a wheelbarrow with hay, a milking stool and a bucket, a duck pond with two ducks, sunflowers and pumpkins
box(36.6, .3, -24.8, .9, .3, .62, WOOD_LIGHT); box(36.6, .6, -24.8, .9, .1, .62, STRAW); // the tray and its hay
box(35.6, .45, -24.8, .08, .06, .06, WOOD_DARK); S.add(CYL, mtx(35.1, .3, -24.8, .05, .95, .05, 0, 0, 1.05), WOOD_DARK); // the handles
S.add(CYL, mtx(37.1, .2, -24.8, .2, .06, .2, Math.PI / 2, 0, 0), WOOD_DARK); // the wheel
BLOCK.push([36.6, -24.8, .6]);
cyl(44.1, 0, -40.6, .04, .5, WOOD_DARK); cyl(44.1, .5, -40.6, .24, .06, WOOD); cyl(44.1, 0, -40.6, .03, .5, WOOD_DARK); // the stool's leg and seat
cyl(45.0, 0, -40.0, .15, .28, TIN); S.add(new T.TorusGeometry(.13, .02, 4, 8), mtx(45.0, .3, -40.0, 1, 1, 1, Math.PI / 2, 0, 0), '#b5c2cc'); // bucket and its handle
BLOCK.push([44.1, -40.6, .3], [45.0, -40.0, .2]);
cyl(57.5, 0, -40.5, 1.6, .03, BLUE); S.add(new T.TorusGeometry(1.6, .07, 5, 18), mtx(57.5, .05, -40.5, 1, 1, 1, Math.PI / 2, 0, 0), '#d9cfbd'); // pond and its stone rim
for (const [x, z, t] of [[56.8, -40.2, .5], [58.3, -41.0, 2.1]]) { ball(x, .16, z, .2, .14, .28, WHITE, t); ball(x + .12 * Math.sin(t), .3, z + .12 * Math.cos(t), .1, .1, .1, WHITE); S.add(CONE_LO, mtx(x + .2 * Math.sin(t), .3, z + .2 * Math.cos(t), .05, .08, .05, Math.PI / 2, t, 0), '#ffa53b'); }
BLOCK.push([57.5, -40.5, 1.8]);
for (let i = 0; i < 4; i++) { // sunflowers along the north wall of the barn, outside it
  const x = 43.6 + i * 2.6, z = -38.7, h = 1.7 + rnd(i) * .4;
  cyl(x, 0, z, .03, h, '#6aa84f'); bl(x - .1, .7, z, .2, .06, .07, '#6aa84f'); bl(x + .1, 1.0, z, .22, .06, .07, '#5f9c46'); // stem and leaves
  S.add(CYL, mtx(x, h + .02, z, .24, .05, .24, Math.PI / 2, 0, 0), '#ffc62e'); // the big yellow head
  S.add(CYL, mtx(x, h + .02, z - .03, .11, .06, .11, Math.PI / 2, 0, 0), '#6b4a2b'); // the dark middle
  BLOCK.push([x, z, .3]);
}
for (let i = 0; i < 4; i++) { // pumpkins along the south wall of the barn, outside it
  const x = 43.6 + i * 1.5 + rnd(i) * .2, z = -23.7 - rnd(i + 4) * .3;
  ball(x, .2, z, .26, .2, .26, i % 2 ? '#f08a2c' : '#e87a22'); cyl(x, .36, z, .04, .12, '#5d8f3b'); BLOCK.push([x, z, .3]);
}

// ---- the hen house: planks, white corners and window, a round door with a ramp and rungs, a red roof with overhang, a weathercock
const HX0 = 42.4, HX1 = 44.6, HZ0 = -20.6, HZ1 = -16.4, HY = 1.9;
for (let z = HZ0 + .14; z < HZ1; z += .28) for (const x of [HX0 - .02, HX1 + .02]) box(x, 0, z, .04, HY, .26, PLANK[Math.floor(rnd(z * 50 + x) * 5)]); // planks on the two long walls
for (let x = HX0 + .14; x < HX1; x += .28) for (const z of [HZ0 - .02, HZ1 + .02]) box(x, 0, z, .26, HY, .04, PLANK[Math.floor(rnd(x * 50 + z) * 5)]); // and the two ends
for (const x of [HX0, HX1]) for (const z of [HZ0, HZ1]) box(x, 0, z, .14, HY + .05, .14, WHITE); // white corner boards
// the round door on the front (-x): a dark opening and a white arch over it, and a ramp with rungs up to it
box(HX0 - .07, 0, -18.5, .04, 1.1, .8, '#4b2f1e'); S.add(new T.TorusGeometry(.4, .05, 5, 12, Math.PI), mtx(HX0 - .07, 1.1, -18.5, 1, 1, 1, 0, Math.PI / 2, 0), WHITE);
S.add(new T.BoxGeometry(1, 1, 1), mtx(41.3, .16, -18.5, 2.03, .06, .8, 0, 0, .158), WOOD_LIGHT); // ramp
for (let k = 0; k < 5; k++) { const x = 40.7 + k * .4; box(x, .02 + (x - 40.3) * .158 + .02, -18.5, .05, .04, .9, WOOD_DARK); } // rungs
// the window on the front: a white frame, and the heart picture from the atlas
box(HX0 - .07, 1.05, -16.9, .04, .5, .5, WHITE);
// the red roof: two sides that meet at a ridge and overhang the walls, with gable ends
const RIDGE = [43.5, 2.9], EAVE = [42.05, 1.75];
const rl = Math.hypot(RIDGE[0] - EAVE[0], RIDGE[1] - EAVE[1]), ra = Math.atan2(RIDGE[1] - EAVE[1], RIDGE[0] - EAVE[0]);
S.add(new T.BoxGeometry(1, .1, 1), mtx((RIDGE[0] + EAVE[0]) / 2, (RIDGE[1] + EAVE[1]) / 2, -18.5, rl + .1, 1, 5.3, 0, 0, ra), RED);
S.add(new T.BoxGeometry(1, .1, 1), mtx(87 - (RIDGE[0] + EAVE[0]) / 2, (RIDGE[1] + EAVE[1]) / 2, -18.5, rl + .1, 1, 5.3, 0, 0, -ra), RED);
for (const z of [HZ0, HZ1]) tri([HX0, HY, z], [HX1, HY, z], [43.5, 2.85, z], WOOD_LIGHT); // gable ends
S.add(new T.BoxGeometry(1, 1, 1), mtx(43.5, 2.9, -18.5, .16, .12, 5.3), RED); // ridge
cyl(43.5, 2.9, -18.5, .03, 0.8, WOOD_DARK); box(43.5, 3.7, -18.5, .5, .03, .05, '#d9a441'); ball(43.6, 3.86, -18.5, .06, .1, .04, '#d9a441'); // weathercock
for (let k = 0; k < 10; k++) box(40.5 + rnd(k) * .7, .02, -21.8 + rnd(k + 9) * 5.6, .32, .05, .12, STRAW, rnd(k) * 3); // straw in front
BLOCK.push([43.5, -18.5, 2.5]);

// ---- the nests: a low box, a round ring of straw, and loose ends. The eggs are in their own mesh.
const NESTS = [[41.3, -21.4], [41.3, -20.4], [41.3, -16.6], [41.3, -15.6]];
for (const [x, z] of NESTS) {
  box(x, 0, z, .55, .22, .5, WOOD_DARK); box(x, .2, z, .6, .04, .56, WOOD_LIGHT);
  S.add(new T.TorusGeometry(.2, .055, 5, 12), mtx(x, .27, z, 1, 1, 1, Math.PI / 2, 0, 0), '#e8c25a');
  for (let k = 0; k < 4; k++) { const a = k * 1.6 + rnd(x + z + k) * .5; S.add(CYL_LO, mtx(x + Math.cos(a) * .22, .3, z + Math.sin(a) * .22, .012, .12, .012, rnd(k) * .6 - .3, 0, Math.cos(a) * .6 - .3), '#d9b24c'); }
}
BLOCK.push([41.3, -18.5, 1.6]);

// ---- cocoa trees: a sign on a post, a ring of white stones round each tree
const CACAO = [[51.5, -22], [55.5, -20.5], [59, -23.5], [52, -17.5], [56, -17], [59.5, -18]];
CACAO.forEach(([x, z]) => { for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; bl(x + Math.cos(a) * .95, .04, z + Math.sin(a) * .95, .13, .07, .11, '#ebe6da'); } BLOCK.push([x, z, .45]); });
box(49.3, 0, -23.2, .08, 1.1, .08, WOOD_DARK);

// trees at the edges, in the same mesh
const EDGE_TREES = [[59.5, -46, 1.3, 'green'], [61.2, -37, 1.1, 'fresh'], [33.3, -26.5, 1, 'pink']];
for (const [x, z, s, kind] of EDGE_TREES) S.add(treeGeo(kind, .35), mtx(x, 0, z, s, s, s, 0, 1.3, 0));

// ---- the grass, the clover, daisies and dandelions: small things, placed where it is free
for (let i = 0; i < 70; i++) {
  const x = 31.5 + rnd(i * 5 + 100) * 29, z = -48.5 + rnd(i * 5 + 101) * 33;
  if (!free(x, z, .25)) continue;
  const kind = i % 3;
  if (kind === 0) { cyl(x, 0, z, .012, .16, '#5b9b48', 0, 0); bl(x, .18, z, .07, .05, .07, '#ffffff'); bl(x, .2, z, .03, .03, .03, '#ffd54a'); } // daisy
  else if (kind === 1) { cyl(x, 0, z, .01, .2, '#5b9b48'); bl(x, .22, z, .05, .05, .05, '#ffe23a'); } // dandelion
  else { for (let k = 0; k < 3; k++) bl(x + Math.cos(k * 2.1) * .06, .03, z + Math.sin(k * 2.1) * .06, .05, .025, .05, '#5fae4b'); } // clover
}

// ---- the sign texture: one canvas holds the store board, the signs and the heart. One mesh shows them all.
const ATLAS = {
  store: [0, 0, 512, 256], heart: [0, 256, 128, 384], farm: [512, 0, 1024, 160], cocoa: [512, 160, 772, 260],
  names: [[0, 384, 256, 448], [256, 384, 512, 448], [512, 384, 768, 448], [768, 384, 1024, 448]] // Bella, Cookie, Luna, Mocha
};
function plank(text, w, h) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d');
  g.fillStyle = '#f7e6c6'; g.fillRect(0, 0, w, h); g.strokeStyle = WOOD; g.lineWidth = Math.max(6, h * .08); g.strokeRect(4, 4, w - 8, h - 8);
  g.fillStyle = '#5a3b22'; g.textAlign = 'center'; g.textBaseline = 'middle';
  let size = Math.floor(h * .62); g.font = `600 ${size}px Fredoka, "Trebuchet MS", sans-serif`;
  while (g.measureText(text).width > w * .85 && size > 10) { size -= 2; g.font = `600 ${size}px Fredoka, "Trebuchet MS", sans-serif`; }
  g.fillText(text, w / 2, h / 2 + size * .04);
  return c;
}
// A red heart on a light blue window picture, drawn as two round lobes and a point.
function heartCanvas() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#9fd0ea'; g.fillRect(0, 0, 128, 128);
  g.fillStyle = '#e8473f'; g.beginPath(); g.moveTo(64, 110); g.bezierCurveTo(20, 80, 4, 58, 4, 40); g.bezierCurveTo(4, 20, 20, 8, 38, 8); g.bezierCurveTo(50, 8, 60, 16, 64, 26); g.bezierCurveTo(68, 16, 78, 8, 90, 8); g.bezierCurveTo(108, 8, 124, 20, 124, 40); g.bezierCurveTo(124, 58, 108, 80, 64, 110); g.fill();
  return c;
}
// The store board: three pictures with a number each. Drawn again only when a number changes.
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
const atlasC = document.createElement('canvas'); atlasC.width = 1024; atlasC.height = 512;
const atlasG = atlasC.getContext('2d');
atlasG.drawImage(plank('Farm', 512, 160), 512, 0); atlasG.drawImage(plank('Cocoa', 260, 100), 512, 160); atlasG.drawImage(heartCanvas(), 0, 256);
STALLS.forEach((s, i) => atlasG.drawImage(plank(s.name, 256, 64), ATLAS.names[i][0], ATLAS.names[i][1]));
// One quad for each sign: where it stands, which way it faces, its size and its part of the atlas.
const signGeo = (() => {
  const P = [], N = [], UV = [], I = [];
  const quad = (x, y, z, ry, w, h, [u0, v0, u1, v1]) => { // v is flipped: canvas row 0 is the top
    const ux = [Math.cos(ry), 0, -Math.sin(ry)], base = P.length / 3;
    for (const [sx, sy, u, v] of [[-w / 2, -h / 2, u0, v0], [w / 2, -h / 2, u1, v0], [w / 2, h / 2, u1, v1], [-w / 2, h / 2, u0, v1]]) {
      P.push(x + ux[0] * sx, y + sy, z + ux[2] * sx); N.push(Math.sin(ry), 0, Math.cos(ry)); UV.push(u, v);
    }
    I.push(base, base + 1, base + 2, base, base + 2, base + 3);
  };
  const uv = r => [r[0] / 1024, 1 - r[3] / 512, r[2] / 1024, 1 - r[1] / 512];
  quad(41.84, 1.9, -36.05, -Math.PI / 2, 1.5, .75, uv(ATLAS.store));             // the store board, beside the door on the front wall
  quad(30.77, 2.95, -34, -Math.PI / 2, 3.2, .9, uv(ATLAS.farm));                 // the Farm sign on the gate
  quad(49.3, 1.35, -23.2, -Math.PI / 2, 1.3, .5, uv(ATLAS.cocoa));              // the Cocoa sign
  quad(HX0 - .1, 1.3, -16.9, -Math.PI / 2, .36, .36, uv(ATLAS.heart));          // the heart in the hen house window
  STALLS.forEach((s, i) => quad(s.x, 1.35, s.fz + (s.fz < BZC ? .05 : -.05), s.fz < BZC ? 0 : Math.PI, 1.6, .4, uv(ATLAS.names[i]))); // the name over each stall
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(N), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(UV), 2)); g.setIndex(I); g.computeBoundingSphere(); return g;
})();

// ---- the cows: how they walk home and out again
const WET = ['rain', 'storm', 'snow'];
const DOOR_Z = -31, OUTSIDE_X = 40.3, AISLE_X = 43.5;
const homeRoute = (c, s) => [[OUTSIDE_X, -39.5], [OUTSIDE_X, DOOR_Z], [AISLE_X, DOOR_Z], [s.x, DOOR_Z], [s.x, s.fz], [s.x, s.sz]];
const outRoute = (c, s) => [[s.x, s.fz], [s.x, DOOR_Z], [AISLE_X, DOOR_Z], [OUTSIDE_X, DOOR_Z], [OUTSIDE_X, -39.5], [c.hx, c.hz]];

export function make(ctx) {
  const { scene, camera, P, D, circles, colliders } = ctx;
  const save = () => ctx.S.extra.farm;
  for (const [x, z] of CACAO) circles.push([x, z, .3]); // the trunks are solid
  for (const [x, z, s] of EDGE_TREES) circles.push([x, z, .45 * s]);
  colliders.push({ x0: 30.4, x1: 62.2, z0: -50.2, z1: -49.8, y0: 0, y1: 2 }, { x0: 61.8, x1: 62.2, z0: -50, z1: -14, y0: 0, y1: 2 }, { x0: 30.4, x1: 62.2, z0: -14.2, z1: -13.8, y0: 0, y1: 2 });
  colliders.push(...barnColliders);
  for (const z of [GZ - 2.3, GZ + 2.3]) colliders.push({ x0: GX - .13, x1: GX + .13, z0: z - .13, z1: z + .13, y0: 0, y1: 9 });
  colliders.push({ x0: 44.95, x1: 46.85, z0: -43.85, z1: -43.15, y0: 0, y1: 1 }); // the water trough
  colliders.push({ x0: HX0 - .1, x1: HX1 + .1, z0: HZ0 - .1, z1: HZ1 + .1, y0: 0, y1: 3 }); // the hen house

  const staticMesh = new T.Mesh(S.build(), seasonal(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })));
  staticMesh.castShadow = staticMesh.receiveShadow = true; scene.add(staticMesh);
  // signs: one mesh with the atlas texture (one draw call)
  const atlasTex = ctx.canvasTex(atlasC);
  const signs = new T.Mesh(signGeo, new T.MeshBasicMaterial({ map: atlasTex }));
  scene.add(signs);
  let storeKey = '';
  const drawStore = f => {
    const k = `${f.milk}|${f.beans}|${f.eggs}`; if (k === storeKey) return; storeKey = k;
    atlasG.clearRect(0, 0, 512, 256); atlasG.drawImage(storeCanvas(f), 0, 0); atlasTex.needsUpdate = true;
  };

  // milk drops over the cows
  const tokMat = new T.MeshLambertMaterial({ color: '#ffffff', emissive: '#4a4a4a', side: T.DoubleSide });
  const toks = new T.InstancedMesh(DROP, tokMat, 4); toks.frustumCulled = false; scene.add(toks);
  for (let i = 0; i < 4; i++) toks.setColorAt(i, new T.Color('#ffffff'));
  toks.instanceColor.needsUpdate = true;

  // eggs: two in each nest, one big cream and one small brown, lying on their side
  const eggs = new T.InstancedMesh(EGG, new T.MeshLambertMaterial({ color: '#ffffff' }), 8); eggs.frustumCulled = false; scene.add(eggs);
  for (let i = 0; i < 8; i++) eggs.setColorAt(i, new T.Color(i % 2 ? '#d9a877' : '#fff3dc'));
  eggs.instanceColor.needsUpdate = true;

  // the cows: each has a body (with legs and spots), a head and a tail, so three meshes a cow
  const cowMat = seasonal(new T.MeshLambertMaterial({ vertexColors: true }));
  const cows = COW_DATA.map((d, i) => {
    const geo = cowGeos(d), g = new T.Group(), head = new T.Group(), tail = new T.Group();
    const body = new T.Mesh(geo.body, cowMat), hm = new T.Mesh(geo.head, cowMat), tm = new T.Mesh(geo.tail, cowMat);
    head.position.set(0, 1.26, .72); head.add(hm);
    tail.position.set(0, 1.1, -.9); tail.add(tm);
    g.add(body, head, tail); scene.add(g);
    const start = [[36.5, -45.5], [39.5, -43], [42, -46.5], [38, -41.5]][i];
    return { d, i, g, head, tail, x: start[0], z: start[1], hx: start[0], hz: start[1], yaw: i * 1.7, mode: 'graze', timer: 2 + i, tx: start[0], tz: start[1], hy: 0, hp: .85, nod: 0, state: 'meadow', route: [], goal: null, wait: 0, lastHome: undefined, fresh: true };
  });
  const COW_BOX = { x0: 35, x1: 43, z0: -47, z1: -41.3 };

  // the hens, the rooster
  const HEN_COLORS = ['#ffffff', '#c57a43', '#3b332e', '#ffffff', '#c57a43', '#ffffff', '#3b332e', '#b5562b'];
  const bodyMat = seasonal(new T.MeshLambertMaterial({ vertexColors: true }));
  const hensBody = new T.InstancedMesh(henBodyGeo(), bodyMat, 8), hensTrim = new T.InstancedMesh(henTrimGeo(), bodyMat, 8);
  hensBody.frustumCulled = hensTrim.frustumCulled = false;
  const hens = HEN_COLORS.map((c, i) => { hensBody.setColorAt(i, new T.Color(c)); return { i, x: 36 + (i % 4) * 1.2, z: -20 + Math.floor(i / 4) * 2, tx: 36, tz: -19, h: i, mode: 'walk', timer: i * .4, s: i === 7 ? 1.25 : 1, flutter: 0, rest: [38 + (i % 3) * .55, -20.6 + i * .3] }; });
  hensBody.instanceColor.needsUpdate = true;
  scene.add(hensBody, hensTrim);
  const HEN_BOX = { x0: 34.2, x1: 39.6, z0: -21.8, z1: -15.6 };

  // the cocoa trees: trunk and crown in one mesh, pods in another, five pods a tree
  const cocoaBase = new T.InstancedMesh(cocoaGeo(), new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), CACAO.length);
  const PODS_PER = 5, pods = new T.InstancedMesh(podGeo(), new T.MeshLambertMaterial({ color: '#ffffff' }), CACAO.length * PODS_PER);
  cocoaBase.frustumCulled = pods.frustumCulled = false;
  const PODS_H = [.72, .95, 1.18, 1.42, 1.7], PODS_A = [0, 1.26, 2.5, 3.8, 5.0];
  const tm = new T.Matrix4(), pm = new T.Matrix4();
  CACAO.forEach(([x, z], i) => {
    const s = 1 + (i % 3) * .05;
    tm.compose(V(x, 0, z), new T.Quaternion().setFromAxisAngle(UP, i * 1.1), V(s, s, s));
    cocoaBase.setMatrixAt(i, tm);
    PODS_H.forEach((h, k) => {
      const a = PODS_A[k] + i * .4, dir = V(Math.cos(a), -.2, Math.sin(a)).normalize(), p = V(Math.cos(a) * .26, h, Math.sin(a) * .26);
      pm.compose(p, new T.Quaternion().setFromUnitVectors(UP, dir), V(.14, .3, .14));
      pods.setMatrixAt(i * PODS_PER + k, pm.clone().premultiply(tm));
    });
  });
  cocoaBase.instanceMatrix.needsUpdate = pods.instanceMatrix.needsUpdate = true;
  scene.add(cocoaBase, pods);
  const RIPE = ['#ffb12e', '#ff8a2b', '#e8553a', '#ffd24a', '#f06a2c'], GREEN = ['#8fbf5a', '#7fb257', '#a3c96a', '#86b85a', '#97c263'];
  let podKey = '';
  const colorPods = f => {
    const k = f.trees.map(x => x <= 0 ? 1 : 0).join(''); if (k === podKey) return; podKey = k;
    CACAO.forEach((_, i) => { for (let j = 0; j < PODS_PER; j++) pods.setColorAt(i * PODS_PER + j, new T.Color(f.trees[i] <= 0 ? RIPE[j] : GREEN[j])); });
    pods.instanceColor.needsUpdate = true;
  };

  // grass tufts: 250 of them in one mesh
  const tuftGeo = (() => { // three thin blades per tuft, each a triangle: two feet and a tip
    const B = [[0, 0, 0, .035, 0, 0, .02, .3, .01], [.05, 0, .02, .085, 0, .02, .07, .24, .04], [-.04, 0, .03, -.005, 0, .03, -.03, .27, .05]];
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(B.flat()), 3)); g.computeVertexNormals(); return g;
  })();
  const GRASS_N = 250, grass = new T.InstancedMesh(tuftGeo, new T.MeshLambertMaterial({ color: '#ffffff', side: T.DoubleSide }), GRASS_N);
  const gm = new T.Matrix4(), gq = new T.Quaternion(), gs = new T.Vector3(1, 1, 1), gp = new T.Vector3(), gc = new T.Color();
  const GRASS_COLS = ['#5fae4b', '#6fbb55', '#4f9c40', '#8bcb5e', '#79b84c'];
  let gi = 0;
  for (let i = 0; gi < GRASS_N && i < 2000; i++) {
    const x = 31 + rnd(i * 2 + 500) * 30, z = -48.8 + rnd(i * 2 + 501) * 34;
    if (!free(x, z, .15)) continue;
    gp.set(x, 0, z); gq.setFromEuler(new T.Euler(0, rnd(i) * 6.28, 0)); gs.set(.8 + rnd(i + 3) * .6, .8 + rnd(i + 4) * .7, .8 + rnd(i + 3) * .6);
    gm.compose(gp, gq, gs); grass.setMatrixAt(gi, gm); grass.setColorAt(gi, gc.set(GRASS_COLS[i % GRASS_COLS.length])); gi++;
  }
  for (let k = gi; k < GRASS_N; k++) { gm.makeScale(0, 0, 0); grass.setMatrixAt(k, gm); }
  grass.instanceMatrix.needsUpdate = true; grass.instanceColor.needsUpdate = true; grass.frustumCulled = false;
  scene.add(grass);

  // targets
  const cowT = cows.map(c => ({
    at: [c.x, 1.4, c.z], r: 3.5, cone: .7, // a cow moves, so aim is a little forgiving
    get label() { return F.cowReady(save(), c.i) ? 'Milk' : 'Pet'; },
    get title() { return c.d.name; },
    get sub() { const f = save(); return F.cowReady(f, c.i) ? 'Milk is ready' : `New milk in ${F.mmss(f.cows[c.i])}`; },
    act() {
      const f = save(), r = F.pickMilk(f, c.i);
      if (!r.ok && r.full) { ctx.ui.toast('The store is full. Use some milk first', true); return; }
      if (!r.ok) { c.nod = 1; ctx.life.burst(c.x, 1.9, c.z, ['#ff8dbb', '#ffffff', '#ffd34d'], 14, .6); return; } // she says moo: a heart and a nod, no sound
      ctx.play('pick'); ctx.life.burst(c.x, 1.8, c.z, ['#ffffff', '#fff6e0'], 18, .6);
      ctx.ui.toast(`You got ${r.gain} milk. Store: ${f.milk}`); ctx.changed();
    }
  }));
  const nestT = NESTS.map(([x, z], i) => ({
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

  // the top row with the store, and the gate banner
  const rowPill = document.createElement('div'); rowPill.className = 'farm-row';
  rowPill.innerHTML = ['milk', 'beans', 'eggs'].map(k => `<span>${ICON[k]}<b data-k="${k}">0</b></span>`).join('');
  hudRow().append(rowPill);
  let rowKey = '';
  const drawRow = f => {
    const k = `${f.milk}|${f.beans}|${f.eggs}`; if (k === rowKey) return; rowKey = k;
    rowPill.querySelector('[data-k=milk]').textContent = f.milk; rowPill.querySelector('[data-k=beans]').textContent = f.beans; rowPill.querySelector('[data-k=eggs]').textContent = f.eggs;
  };

  // Is a ball of radius r at (x, y, z) in the camera's view? A wide cone is enough.
  const fwd = new T.Vector3(), toC = new T.Vector3();
  const seen = (x, y, z, r) => {
    camera.getWorldDirection(fwd); toC.set(x - camera.position.x, y - camera.position.y, z - camera.position.z);
    const d = toC.length(); if (d < r) return true;
    const half = Math.atan(Math.tan(camera.fov * Math.PI / 360) * Math.sqrt(1 + camera.aspect * camera.aspect)) + Math.asin(Math.min(1, r / d));
    return fwd.angleTo(toC) < half + .05;
  };
  const near = () => Math.hypot(P.x - 46, P.z + 32) < 60 && !ctx.inShop();
  const lerp = (a, b, k) => a + (b - a) * Math.min(1, k);
  const turn = (a, b, k) => { let d = b - a; d = Math.atan2(Math.sin(d), Math.cos(d)); return a + d * Math.min(1, k); };
  const rr = (a, b) => a + Math.random() * (b - a);
  const tmpQ = new T.Quaternion(), tmpE = new T.Euler(), tmpM = new T.Matrix4(), tmpP = new T.Vector3(), tmpS = new T.Vector3();
  const hideM = new T.Matrix4().makeScale(0, 0, 0);

  return {
    update(dt, t, playing) {
      const f = save();
      if (!f) return;
      const nearFarm = near(), night = sky.night > .5, homeNow = night || WET.includes(ctx.S.extra.weather?.weather);
      if (playing) F.tick(f, Math.min(dt, .25)); // a long frame in the background counts as a quarter second
      if (!f.seen && playing && P.x > D.FARM.x0 + 1 && P.x < D.FARM.x1 && P.z > D.FARM.z0 && P.z < D.FARM.z1) { f.seen = true; ctx.ui.banner('Your farm!', 'Milk and cocoa make chocolate. The factory is in the windmill'); ctx.changed(); }
      const cowsSeen = nearFarm, hensSeen = nearFarm && seen(39.5, .5, -18.5, 7), cocoaSeen = nearFarm && seen(55.5, 1.6, -19.5, 7), tokSeen = nearFarm && seen(46, 1, -31, 22), grassSeen = nearFarm && seen(46, .1, -32, 22);
      grass.visible = grassSeen;
      signs.visible = nearFarm || seen(46, 2, -30, 12);
      drawStore(f); drawRow(f); colorPods(f);
      rowPill.classList.toggle('on', nearFarm || (playing && Math.hypot(P.x - D.MILL.x, P.z - D.MILL.z) < 14 && !ctx.inShop()));

      // cows: in the morning or when it's dry they graze in the meadow; at night, or in rain, storm or snow, they walk home one
      // after the other, through the door into their own stall, and stay there facing the aisle
      for (const c of cows) {
        const s = STALLS[c.i], d = Math.hypot(P.x - c.x, P.z - c.z);
        c.g.visible = cowsSeen;
        if (c.fresh) { // a game loaded at night: the cows are already at home
          c.fresh = false;
          if (homeNow) { c.state = 'in'; c.x = s.x; c.z = s.sz; c.yaw = s.yaw; }
        }
        if (homeNow !== c.lastHome) { c.lastHome = homeNow; c.wait = (homeNow ? 2.5 : 3.5) * c.i; } // one after the other
        let walking = false;
        if (c.route.length) { // follow the waypoints; they keep the cow out of the walls
          const w = c.route[0], dx = w[0] - c.x, dz = w[1] - c.z, L = Math.hypot(dx, dz);
          if (L < .3) c.route.shift();
          else { const k = Math.min(L, .7 * dt); c.x += dx / L * k; c.z += dz / L * k; c.yaw = turn(c.yaw, Math.atan2(dx, dz), 4 * dt); walking = true; }
          if (!c.route.length) { c.state = c.goal; c.goal = null; c.mode = c.state === 'in' ? 'stall' : 'graze'; c.timer = rr(2, 4); if (c.state === 'in') { c.x = s.x; c.z = s.sz; c.yaw = s.yaw; } }
        } else if (c.state === 'meadow' && homeNow) { c.wait -= dt; if (c.wait <= 0) { c.route = homeRoute(c, s); c.goal = 'in'; } }
        else if (c.state === 'in' && !homeNow) { c.wait -= dt; if (c.wait <= 0) { c.route = outRoute(c, s); c.goal = 'meadow'; } }
        else if (c.state === 'meadow') { // grazing and wandering in the meadow
          if (c.mode === 'walk') {
            const dx = c.tx - c.x, dz = c.tz - c.z, L = Math.hypot(dx, dz);
            if (L < .15) { c.mode = 'graze'; c.timer = rr(3, 7); }
            else { const k = Math.min(L, .5 * dt); c.x += dx / L * k; c.z += dz / L * k; c.yaw = turn(c.yaw, Math.atan2(dx, dz), 3 * dt); walking = true; }
          } else {
            c.timer -= dt;
            if (c.timer <= 0 && d > 2) { c.mode = 'walk'; c.tx = rr(COW_BOX.x0, COW_BOX.x1); c.tz = rr(COW_BOX.z0, COW_BOX.z1); }
            else if (c.timer <= 0) c.timer = rr(3, 6);
          }
          c.x = Math.min(COW_BOX.x1, Math.max(COW_BOX.x0, c.x)); c.z = Math.min(COW_BOX.z1, Math.max(COW_BOX.z0, c.z));
        }
        c.g.position.set(c.x, 0, c.z); c.g.rotation.y = c.yaw; cowT[c.i].at[0] = c.x; cowT[c.i].at[2] = c.z;
        // head: up when walking, down at the grass or at the trough, down and low at night, up and turned to you when close
        const resting = c.state === 'in' && night;
        let ty = walking ? .05 : resting ? 1.0 : c.state === 'in' || c.mode === 'graze' ? .8 : .05, tyaw = 0;
        if (d < 9 && !resting && !walking) { tyaw = Math.atan2(P.x - c.x, P.z - c.z) - c.yaw; tyaw = Math.atan2(Math.sin(tyaw), Math.cos(tyaw)); ty = .05; }
        c.hp = lerp(c.hp, ty, 4 * dt); c.hy = lerp(c.hy, Math.max(-1.1, Math.min(1.1, tyaw)), 4 * dt);
        c.nod = Math.max(0, c.nod - dt);
        const nodAmt = c.nod > 0 ? Math.sin(c.nod * 18) * .22 : 0;
        c.head.rotation.set(c.hp + nodAmt, c.hy, 0, 'YXZ');
        c.tail.rotation.set(-.25, 0, Math.sin(t * 2.2 + c.i) * .35);
        const ready = F.cowReady(f, c.i);
        const sc = ready && cowsSeen ? .9 : 0;
        tmpP.set(c.x, 2.12 + Math.sin(t * 3 + c.i) * .06, c.z); tmpS.set(sc, sc, sc);
        tmpM.compose(tmpP, tmpQ.identity(), tmpS); toks.setMatrixAt(c.i, tmpM);
      }
      for (let i = 0; i < cows.length; i++) for (let j = i + 1; j < cows.length; j++) { // keep 2 m apart in the meadow
        const a = cows[i], b = cows[j];
        if (a.state !== 'meadow' || b.state !== 'meadow' || a.route.length || b.route.length) continue; // only the cows grazing keep apart
        const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz);
        if (d < 2 && d > 0) { const k = (2 - d) / 2 / d; a.x -= dx * k; a.z -= dz * k; b.x += dx * k; b.z += dz * k; }
      }
      if (!cowsSeen) for (let i = 0; i < 4; i++) toks.setMatrixAt(i, hideM);
      toks.instanceMatrix.needsUpdate = true; toks.visible = tokSeen;

      // eggs: two a nest when it has them, none when it doesn't (or the hens are out of view)
      NESTS.forEach(([x, z], i) => {
        for (let k = 0; k < 2; k++) {
          const has = f.hens.nests[i] && hensSeen, big = k === 0, sz = big ? .075 : .064;
          if (!has) { eggs.setMatrixAt(i * 2 + k, hideM); continue; }
          tmpP.set(x + (big ? -.07 : .08), .3, z + (big ? .05 : -.06)); tmpQ.setFromEuler(tmpE.set(0, k * 1.3, Math.PI / 2));
          tmpS.set(sz, big ? .17 : .14, sz); tmpM.compose(tmpP, tmpQ, tmpS); eggs.setMatrixAt(i * 2 + k, tmpM);
        }
      });
      eggs.instanceMatrix.needsUpdate = true; eggs.visible = hensSeen;

      // hens: they walk (with a little bob on their legs), peck and flutter, and at night they stand in front of the house
      hensBody.visible = hensTrim.visible = hensSeen;
      if (hensSeen) for (const h of hens) {
        const dp = Math.hypot(P.x - h.x, P.z - h.z);
        if (night && h.mode !== 'rest' && h.mode !== 'walk') { h.mode = 'walk'; h.tx = h.rest[0]; h.tz = h.rest[1]; }
        if (!night && h.mode === 'rest') { h.mode = 'walk'; h.tx = rr(HEN_BOX.x0, HEN_BOX.x1); h.tz = rr(HEN_BOX.z0, HEN_BOX.z1); }
        let bob = 0;
        if (h.mode === 'walk') {
          const dx = h.tx - h.x, dz = h.tz - h.z, L = Math.hypot(dx, dz), sp = (dp < 3.5 ? 1.2 : .45) * h.s;
          if (L < .15) { h.mode = night ? 'rest' : 'peck'; h.timer = rr(1, 3); }
          else { const k = Math.min(L, sp * dt); h.x += dx / L * k; h.z += dz / L * k; h.h = turn(h.h, Math.atan2(dx, dz), 4 * dt); bob = Math.abs(Math.sin(t * 14 + h.i)) * .02; }
        } else if (h.mode === 'peck') {
          h.timer -= dt; if (h.timer <= 0) { h.mode = 'walk'; h.tx = rr(HEN_BOX.x0, HEN_BOX.x1); h.tz = rr(HEN_BOX.z0, HEN_BOX.z1); }
        }
        h.x = Math.min(HEN_BOX.x1 + .6, Math.max(HEN_BOX.x0 - .6, h.x)); h.z = Math.min(HEN_BOX.z1 + .4, Math.max(HEN_BOX.z0 - .4, h.z));
        h.flutter = dp < 3.5 ? Math.min(1, h.flutter + dt * 4) : Math.max(0, h.flutter - dt * 2);
        const pitch = h.mode === 'peck' ? .55 + .25 * Math.sin(t * 14 + h.i) : 0, hop = bob + (h.flutter > 0 ? Math.abs(Math.sin(t * 16 + h.i)) * .25 * h.flutter : 0);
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
      for (let i = 0; i < NESTS.length; i++) if (f.hens.nests[i]) out.push(nestT[i]);
      for (let i = 0; i < CACAO.length; i++) if (F.treeRipe(f, i)) out.push(cocoaT[i]);
      return out;
    },
    goal() { return null; },
    refresh() { drawStore(save()); drawRow(save()); }
  };
}

// ---------- the animals and the trees: shapes ----------
// The cows. Each has a body (with legs and spots), a head and a tail, so three meshes a cow.
const COW_DATA = [
  { name: 'Bella', base: '#fffaf2', spot: '#2d2825', legSpot: [2], spots: [[1, .3, .2, .24], [-1, .1, -.3, .2], [.3, 1, -.1, .2], [.5, .2, -.9, .16], [-.2, .3, .95, .14], [-.8, .6, .5, .15]] },
  { name: 'Cookie', base: '#fffaf2', spot: '#c98a4b', legSpot: [0, 1], spots: [[1, -.1, -.4, .2], [-.9, .3, .3, .26], [.1, .95, .3, .22], [.6, .4, .7, .14], [-.3, .1, -.9, .18]] },
  { name: 'Luna', base: '#fffaf2', spot: '#6d4326', legSpot: [3], spots: [[.95, .5, -.2, .18], [-1, -.1, .2, .28], [.2, 1, .4, .15], [.4, .3, .95, .13], [-.2, .8, -.7, .17], [.6, -.4, -.7, .12]] },
  { name: 'Mocha', base: '#f3e6d3', spot: '#7b4a2a', legSpot: [1], spots: [[1, .2, .3, .12], [.9, .5, -.4, .1], [-1, .25, -.3, .12], [-.85, .6, .4, .1], [.1, 1, .1, .12], [.5, 1, -.6, .1], [-.4, .9, -.6, .11], [.3, .3, 1, .1], [-.5, .3, 1, .11]] }
];
const RADII = [.46, .42, .92], BODY_C = [0, .92, 0]; // the body is an ellipsoid with these half sizes, centred here: a bit longer and lower than before
const LEG_XZ = [[.3, .55], [-.3, .55], [.3, -.55], [-.3, -.55]]; // front left, front right, back left, back right

function cowGeos(d) {
  const B = new Mesher(), H = new Mesher(), Tl = new Mesher(), { base, spot } = d;
  // Body: torso, four legs that flow into the belly, hooves, the udder and its teats, and the spots on the torso.
  B.add(SPH_MID, mtx(BODY_C[0], BODY_C[1], BODY_C[2], RADII[0], RADII[1], RADII[2]), base);
  for (const u of d.spots) { const L = Math.hypot(u[0], u[1], u[2]), k = u.slice(0, 3).map(x => x / L); B.add(SPH_MID, mtx(BODY_C[0] + RADII[0] * k[0], BODY_C[1] + RADII[1] * k[1], BODY_C[2] + RADII[2] * k[2], u[3], u[3] * .7, u[3] * .9), spot); }
  LEG_XZ.forEach(([x, z], i) => {
    B.add(LEG, mtx(x, 0, z, 1, 1, 1), d.legSpot.includes(i) ? spot : base); // one or two legs have the spot colour
    B.add(CYL_LO, mtx(x, .05, z, .105, .1, .105), '#3a2d28'); // a dark hoof
  });
  B.add(SPH_MID, mtx(0, .6, -.36, .2, .13, .2), PINK);
  for (const x of [-.08, .08]) B.add(CYL_LO, mtx(x, .47, -.36, .03, .1, .03), PINK);
  // Head: a big round face with a soft pale muzzle, pink nose, eyes with a shine, ears, and small horns.
  H.add(SPH_MID, mtx(0, -.08, .28, .34, .33, .36), base);
  H.add(SPH_MID, mtx(0, -.1, .27, .3, .3, .3), spot); // patch on the top of the face
  H.add(SPH_MID, mtx(0, -.24, .6, .2, .16, .18), '#f6c3c0');
  H.add(SPH_MID, mtx(0, -.2, .8, .11, .09, .1), '#f48fa8');
  for (const s of [-1, 1]) {
    H.add(SPH_LO, mtx(.17 * s, .06, .46, .065, .065, .05), '#1d1a18');
    H.add(SPH_LO, mtx(.15 * s, .09, .5, .02, .02, .02), '#ffffff');
    H.add(SPH_MID, mtx(.38 * s, .05, .18, .2, .09, .1, 0, 0, -.35 * s), spot);
    H.add(CONE_LO, mtx(.17 * s, .3, .3, .04, .15, .04, 0, 0, .35 * s), '#f3e7cc');
  }
  // Tail: a thin string with a dark tuft at the end, hanging from the rump.
  Tl.add(CYL_LO, mtx(0, -.38, 0, .025, .76, .025), base);
  Tl.add(SPH_LO, mtx(0, -.8, 0, .08, .1, .08), spot);
  return { body: B.build(), head: H.build(), tail: Tl.build() };
}

// Chicken body: white, the colour comes from each hen. Wings and tail are part of it. The body is lifted so the legs show.
function henBodyGeo() {
  const M = new Mesher();
  M.add(SPH_LO, mtx(0, .36, 0, .2, .2, .27), '#ffffff');
  M.add(SPH_LO, mtx(0, .62, .15, .12, .12, .12), '#ffffff');
  for (const s of [-1, 1]) M.add(SPH_LO, mtx(.2 * s, .35, -.02, .04, .14, .17), '#ffffff');
  M.add(CONE_LO, mtx(0, .44, -.27, .12, .18, .1, -.9, 0, 0), '#ffffff');
  return M.build();
}
// Comb, beak, wattle, and the two orange legs with three toes in front and one behind. Same on every hen.
function henTrimGeo() {
  const M = new Mesher();
  M.add(SPH_LO, mtx(0, .75, .14, .03, .06, .05), '#e23b3b');
  M.add(SPH_LO, mtx(0, .62, .26, .03, .05, .03), '#e23b3b');
  M.add(CONE_LO, mtx(0, .62, .28, .05, .1, .05, Math.PI / 2, 0, 0), '#ffb23b');
  for (const s of [-1, 1]) {
    const lx = .06 * s;
    M.box(lx, 0, 0, .05, .16, .05, ORANGE); // the leg, from the ground up into the body
    for (const dx of [-.03, 0, .03]) M.box(lx + dx, 0, .045, .022, .02, .07, ORANGE); // three toes in front
    M.box(lx, 0, -.04, .024, .02, .05, ORANGE); // one behind
  }
  return M.build();
}

// A flat leaf for the cocoa trees, long along its own z: a dark diamond with a ridge, 8 triangles.
// (The cocoa crown comes from trees.js.)
// One cocoa tree: a bare trunk with three branches, and a full round crown.
function cocoaGeo() {
  const M = new Mesher();
  M.add(new T.CylinderGeometry(.1, .16, 2.0, 6).translate(0, 1.0, 0), ID, '#7a4f2e');
  M.add(new T.CylinderGeometry(.11, .15, .45, 6).translate(0, .3, 0), ID, '#8d5c38'); // a bark band
  const br = [[0, 1.75, 0, .5, 2.45, .15], [.45, 2.0, .1, .7, 2.6, .05], [-.4, 1.9, .3, -.55, 2.7, .45], [.1, 1.85, -.5, .2, 2.75, -.6]];
  for (const [x0, y0, z0, x1, y1, z1] of br) M.add(new T.CylinderGeometry(.06, .035, 1, 5).translate(0, .5, 0), between([x0, y0, z0], [x1, y1, z1], 1), '#7a4f2e');
  M.add(crown('green'), new T.Matrix4().makeScale(1.15, 1.05, 1.15).setPosition(0, 2.95, 0)); // full and leafy, like the other trees
  return M.build();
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
