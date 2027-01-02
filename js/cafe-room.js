// The café's building: the outside (powder-blue walls, a teal roof, striped awnings, a terrace with parasols, fences and
// string lights) and the inside (wood floor, tiled counter wall, coffee machine, glass case, menu board, tables and chairs).
// The rules are in f-cafe-data.js. Everything is made here, in a few meshes, so the room stays cheap to draw.
import * as T from '../vendor/three.js';
import { Mesher } from './mesher.js';
import { sweetGeo } from './f-bake.js';
import * as D from './data.js';
import * as F from './f-cafe-data.js';
import { sky, isNight } from './sky.js';

export const MACHINE = [-3.55, 1.2, -87], CASE = [1.5, 1.2, -87]; // the coffee machine and the glass case, both on the counter at the back

// ---- the building. X0..Z1 are the outside of the walls; the inside faces are IX0..IZ1; the front wall is the one at Z1, facing the garden
const { x0: X0, x1: X1, z0: Z0, z1: Z1 } = D.CAFE;        // -7, 5, -88, -79
const W = .35, FZ = Z1 - W / 2, RX = X1 - W / 2;         // wall thickness; the middle of the front wall; the middle of the right wall
const IX0 = X0 + W, IX1 = X1 - W, IZ0 = Z0 + W, IZ1 = Z1 - W; // the inside faces
const H = 3.8, CEIL = 3.75;                               // wall height, and the ceiling inside
const EF = Z1 + .6, EB = Z0 - .6, RZ = (EF + EB) / 2;     // the roof's eaves stick out 60 cm; the ridge is in the middle
const EAVE = 3.85, RIDGE = 6.25;                          // the roof's height at the eaves and at the ridge
const LW = { x0: -6.3, x1: -3, y0: .9, y1: 2.6 }, RW = { x0: 1, x1: 4.3, y0: .9, y1: 2.6 }; // the two big windows at the front
const DOOR = { x0: D.CAFE.door[0], x1: D.CAFE.door[1], h: 2.6 };
const SIDE = { z0: -83.4, z1: -81.8, y0: 1, y1: 2.3 };    // the small window on the right wall
const LAND = D.CAFE_LAND, CX = (X0 + X1) / 2, CXM = [CX, -83.5]; // the middle of the building
const CASE_X0 = .3, CASE_X1 = 2.7, CASE_Z0 = -87.3, CASE_Z1 = -86.7; // the inside of the glass case
const CASE_C = [(CASE_X0 + CASE_X1) / 2, (CASE_Z0 + CASE_Z1) / 2];  // its middle
const LEVEL_Y = [1.1, 1.6, 2.1], ROW_Z = [-87.14, -86.86], PASTRY_S = .9; // the three shelves of the case, the two rows, the size of a sweet

// ---- colours: powder-blue boards with white trim, a teal roof, coral and white stripes, pastel inside
const BLUE = '#bfe0f0', WHITE = '#ffffff', TEAL = '#4fa8a0', TEAL_D = '#2f7f78', TEAL_L = '#66bdb4', CORAL = '#ff8a7a';
const GRASS = '#9ad66b', GROUT = '#d8c9ae', STONE = '#f4ecdc', STONE2 = '#e9dcc4', GLASS = '#e2f6ff', WARM = '#ffe3a3';
const WOOD = '#d9a56a', WOOD_D = '#a87445', WOOD_L = '#f0d3a0', PINK = '#f7a8c4', PINK_L = '#ffd9e6', MINT = '#a9dcc6', CREAM = '#fff1e1';
const CREAM2 = '#fff8f0', POT = '#d9825a', LEAF = '#5fae4c', LEAF_D = '#4a8f3f', BROWN = '#7a4a2a', DARK = '#6b5a4a', STEEL = '#dfe8ee';
const RED = '#d0394a', BLACK = '#2b2b33', HEARTS = ['#ff8dbb', '#ffd34d', '#b9a6ff', '#8fd8b5', '#ff9d6b'], PENNANT = [CORAL, MINT, '#ffd34d', PINK, '#b9a6ff'];

// ---- shared shapes and materials
const BOX = new T.BoxGeometry(1, 1, 1), BALL = new T.IcosahedronGeometry(1, 0), TORUS = new T.TorusGeometry(1, .16, 6, 12), CYL12 = new T.CylinderGeometry(1, 1, 1, 12), CYL24 = new T.CylinderGeometry(1, 1, 1, 24);
const M4 = (x, y, z, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) => new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), new T.Vector3(sx, sy, sz));
// A box by its middle (x, y, z), with its size and its turn in radians
const cb = (M, x, y, z, w, h, d, c, rx = 0, ry = 0, rz = 0) => M.add(BOX, M4(x, y, z, w, h, d, rx, ry, rz), c);
// A box by its edges: from x0 to x1, y0 to y1 and z0 to z1
const bx = (M, x0, x1, y0, y1, z0, z1, c) => cb(M, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, c);
// A round post standing on y0 (its bottom), radius r and height h
const cy = (M, x, y0, z, r, h, c, seg = CYL12, rx = 0) => M.add(seg, M4(x, y0 + h / 2, z, r, h, r, rx, 0, 0), c);
const ball = (M, x, y, z, r, c, sy = 1) => M.add(BALL, M4(x, y, z, r, r * sy, r), c);
// A thin rod from a to b
const rod = (M, a, b, th, c) => {
  const d = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), len = d.length();
  const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(1, 0, 0), d.clone().normalize());
  M.add(BOX, new T.Matrix4().compose(new T.Vector3((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), q, new T.Vector3(len, th, th)), c);
};
// A flat shape from points (a fan from the first point), made on both sides so it shows from either side: gables, canopies, glass, pennants
function face(M, pts, c) {
  const g = new T.BufferGeometry(), p = [], idx = [];
  for (const q of pts) p.push(...q);
  for (let i = 1; i < pts.length - 1; i++) idx.push(0, i, i + 1);
  g.setAttribute('position', new T.BufferAttribute(new Float32Array(p), 3));
  g.setAttribute('normal', new T.BufferAttribute(new Float32Array(pts.length * 3), 3)); // filled in below from the first three points
  const a = pts[0], b = pts[1], d = pts[2], u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
  let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const l = Math.hypot(...n) || 1; n = n.map(k => k / l);
  const nn = g.attributes.normal.array; for (let i = 0; i < pts.length; i++) nn.set(n, i * 3);
  g.setIndex(idx); M.add(g, undefined, c);
}
const two = (M, pts, c) => { face(M, pts, c); face(M, [...pts].reverse(), c); };
// A picket fence along x or z: posts every 2 m, two rails and pickets every 26 cm
function picket(M, x0, z0, x1, z1) {
  const along = Math.abs(x1 - x0) > Math.abs(z1 - z0), L = along ? Math.abs(x1 - x0) : Math.abs(z1 - z0);
  const ux = along ? Math.sign(x1 - x0) : 0, uz = along ? 0 : Math.sign(z1 - z0), mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
  for (const y of [.35, .75]) cb(M, mx, y, mz, along ? L : .05, .07, along ? .05 : L, WHITE);
  for (let t = 0; t < L - .05; t += .26) { const x = x0 + ux * (t + .05), z = z0 + uz * (t + .05); cb(M, x, .5, z, along ? .08 : .05, 1, along ? .05 : .08, WHITE); }
  for (let t = 0; t <= L + .01; t += 2) { const x = x0 + ux * Math.min(t, L), z = z0 + uz * Math.min(t, L); cb(M, x, .5, z, .12, 1.05, .12, WHITE); }
}
// Quads with texture coordinates: the roof tiles
class Quads {
  constructor() { this.p = []; this.n = []; this.u = []; this.i = []; }
  quad(a, b, c, d, n, uv = [0, 0, 1, 0, 1, 1, 0, 1]) {
    const o = this.p.length / 3;
    for (const v of [a, b, c, d]) this.p.push(...v);
    for (let k = 0; k < 4; k++) this.n.push(...n);
    this.u.push(...uv); this.i.push(o, o + 1, o + 2, o, o + 2, o + 3);
  }
  build() {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(this.p), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(this.n), 3));
    g.setAttribute('uv', new T.BufferAttribute(new Float32Array(this.u), 2)); g.setIndex(this.i);
    return g;
  }
}
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
// a heart drawn on a canvas, for the menu board
function heart(g, x, y, s, c) {
  g.fillStyle = c; g.beginPath(); g.moveTo(x, y + s * .35);
  g.bezierCurveTo(x - s * .9, y - s * .15, x - s * .5, y - s * .8, x, y - s * .25);
  g.bezierCurveTo(x + s * .5, y - s * .8, x + s * .9, y - s * .15, x, y + s * .35); g.fill();
}

export function makeRoom(ctx, root) {
  const { colliders, circles, P } = ctx;
  const O = new Mesher(), GL = new Mesher(), GLOW = new Mesher(), GLOWIN = new Mesher(), IN = new Mesher(), DR = new Mesher(), TR = new Mesher();
  const vcMat = new T.MeshLambertMaterial({ vertexColors: true });
  const glassMat = new T.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: .12, depthWrite: false, side: T.DoubleSide });
  const inMat = new T.MeshLambertMaterial({ vertexColors: true, emissive: new T.Color(0, 0, 0) }); // the inside glows warm at night, once the café is open
  const glowMat = new T.MeshBasicMaterial({ vertexColors: true });   // lit by itself: the bulbs and the windows at night
  // a soft warm glow (a sprite, drawn over the sign at night)
  const glowTex = (() => { const c = canvas(128, 128), g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,227,163,.9)'); gr.addColorStop(.5, 'rgba(255,200,120,.25)'); gr.addColorStop(1, 'rgba(255,200,120,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return ctx.canvasTex(c); })();

  // ================= THE OUTSIDE
  // the front wall: piers, the two windows, and the door opening (the lintel is above it)
  const fw = (x0, x1, y0, y1) => bx(O, x0, x1, y0, y1, Z1 - W, Z1, BLUE);
  fw(X0, LW.x0, 0, H); fw(LW.x0, LW.x1, 0, LW.y0); fw(LW.x0, LW.x1, LW.y1, H); fw(LW.x1, DOOR.x0, 0, H);
  fw(DOOR.x0, DOOR.x1, DOOR.h, H); fw(DOOR.x1, RW.x0, 0, H); fw(RW.x0, RW.x1, 0, RW.y0); fw(RW.x0, RW.x1, RW.y1, H); fw(RW.x1, X1, 0, H);
  bx(O, X0, X1, 0, H, Z0, Z0 + W, BLUE);                                   // back
  bx(O, X0, X0 + W, 0, H, Z0, Z1, BLUE);                                   // left
  bx(O, X1 - W, X1, 0, H, Z0, SIDE.z0, BLUE); bx(O, X1 - W, X1, 0, H, SIDE.z1, Z1, BLUE); // right, with its small window
  bx(O, X1 - W, X1, 0, SIDE.y0, SIDE.z0, SIDE.z1, BLUE); bx(O, X1 - W, X1, SIDE.y1, H, SIDE.z0, SIDE.z1, BLUE);
  for (const [x, z] of [[X0, Z1], [X1, Z1], [X0, Z0], [X1, Z0]]) bx(O, x - .09, x + .09, 0, H + .02, z - .09, z + .09, WHITE); // corner posts
  // the gables at both ends: the wall goes up to the roof's slope
  const yF = EAVE + (EF - Z1) * (RIDGE - EAVE) / (EF - RZ), yB = EAVE + (Z0 - EB) * (RIDGE - EAVE) / (RZ - EB);
  for (const x of [X0, X1]) two(O, [[x, H, Z1], [x, yF, Z1], [x, RIDGE, RZ], [x, yB, Z0], [x, H, Z0]], BLUE);

  // the two big windows: white frames, a cross of bars, the glass, and a warm pane at night
  for (const w of [LW, RW]) {
    const mx = (w.x0 + w.x1) / 2, my = (w.y0 + w.y1) / 2;
    bx(O, w.x0 - .06, w.x1 + .06, w.y1, w.y1 + .1, Z1, Z1 + .08, WHITE);      // top
    bx(O, w.x0 - .06, w.x1 + .06, w.y0 - .1, w.y0, Z1, Z1 + .08, WHITE);      // sill
    for (const x of [w.x0 - .06, w.x1]) bx(O, x, x + .06, w.y0 - .1, w.y1 + .1, Z1, Z1 + .08, WHITE); // sides
    bx(O, mx - .03, mx + .03, w.y0, w.y1, Z1, Z1 + .05, WHITE);               // the upright bar
    bx(O, w.x0, w.x1, my - .03, my + .03, Z1, Z1 + .05, WHITE);               // the cross bar
    two(GL, [[w.x0, w.y0, FZ], [w.x1, w.y0, FZ], [w.x1, w.y1, FZ], [w.x0, w.y1, FZ]], GLASS);
    two(GLOW, [[w.x0, w.y0, FZ], [w.x1, w.y0, FZ], [w.x1, w.y1, FZ], [w.x0, w.y1, FZ]], WARM); // the warm pane, seen from outside at night
    // a flower box under the window, with a row of flowers. It stands in front of the wall, so the player can't walk into it
    bx(O, w.x0 - .05, w.x1 + .05, .62, .86, Z1 + .08, Z1 + .36, WOOD_D);
    for (let i = 0; i < 9; i++) ball(O, w.x0 + .2 + i * (w.x1 - w.x0 - .4) / 8, .98 + (i % 2) * .05, Z1 + .22, .1, ['#ff8dbb', '#ffffff', '#ffd34d', '#b9a6ff', '#ff9d6b'][i % 5]);
    colliders.push({ x0: w.x0 - .05, x1: w.x1 + .05, z0: Z1 + .08, z1: Z1 + .36, y0: 0, y1: 1.05 });
  }
  // the small window on the right wall: white frame, glass, and a warm pane at night
  bx(O, X1 - .02, X1 + .08, SIDE.y1, SIDE.y1 + .1, SIDE.z0 - .06, SIDE.z1 + .06, WHITE);
  bx(O, X1 - .02, X1 + .08, SIDE.y0 - .1, SIDE.y0, SIDE.z0 - .06, SIDE.z1 + .06, WHITE);
  for (const z of [SIDE.z0 - .06, SIDE.z1]) bx(O, X1 - .02, X1 + .08, SIDE.y0 - .1, SIDE.y1 + .1, z, z + .06, WHITE);
  two(GL, [[RX, SIDE.y0, SIDE.z0], [RX, SIDE.y0, SIDE.z1], [RX, SIDE.y1, SIDE.z1], [RX, SIDE.y1, SIDE.z0]], GLASS);
  two(GLOW, [[RX, SIDE.y0, SIDE.z0], [RX, SIDE.y0, SIDE.z1], [RX, SIDE.y1, SIDE.z1], [RX, SIDE.y1, SIDE.z0]], WARM);
  // the frame of the door, and the step in front of it
  bx(O, DOOR.x0 - .1, DOOR.x0, 0, DOOR.h + .05, Z1, Z1 + .08, WHITE); bx(O, DOOR.x1, DOOR.x1 + .1, 0, DOOR.h + .05, Z1, Z1 + .08, WHITE);
  bx(O, DOOR.x0 - .1, DOOR.x1 + .1, DOOR.h, DOOR.h + .12, Z1, Z1 + .08, WHITE);
  bx(O, DOOR.x0 - .1, DOOR.x1 + .1, 0, .12, Z1, Z1 + .45, STONE2);

  // the roof: two teal slopes with tiles, a ridge cap, a fascia along the front and back
  const tiles = canvas(256, 256), tg = tiles.getContext('2d'); tg.fillStyle = TEAL; tg.fillRect(0, 0, 256, 256);
  for (let r = 0; r < 8; r++) for (let c = 0; c < 4; c++) {
    const ox = (c + (r % 2) * .5) * 64, oy = r * 32;
    tg.fillStyle = r % 2 ? TEAL : TEAL_L; tg.beginPath(); tg.arc(ox + 32, oy + 32, 32, 0, Math.PI); tg.fill();
    tg.strokeStyle = TEAL_D; tg.lineWidth = 3; tg.beginPath(); tg.arc(ox + 32, oy + 32, 31, 0, Math.PI); tg.stroke();
  }
  const roofTex = ctx.canvasTex(tiles); roofTex.wrapS = roofTex.wrapT = 1000;
  const XL = X0 - .35, XR = X1 + .35, RQ = new Quads(), ROOF_UV = [0, 0, 5, 0, 5, 2.5, 0, 2.5];
  RQ.quad([XL, EAVE, EF], [XR, EAVE, EF], [XR, RIDGE, RZ], [XL, RIDGE, RZ], [0, .9, .43], ROOF_UV);
  RQ.quad([XL, RIDGE, RZ], [XR, RIDGE, RZ], [XR, EAVE, EB], [XL, EAVE, EB], [0, .9, -.43], ROOF_UV);
  root.add(new T.Mesh(RQ.build(), new T.MeshLambertMaterial({ map: roofTex, side: T.DoubleSide })));
  bx(O, XL, XR, RIDGE - .02, RIDGE + .12, RZ - .2, RZ + .2, TEAL_D);
  bx(O, XL, XR, 3.6, 4.3, EF, EF + .1, WHITE); bx(O, XL, XR, 3.6, 4.3, EB - .1, EB, WHITE);
  // the giant coffee cup on the ridge, on a stone plinth
  bx(O, 1.35, 2.45, 5.3, RIDGE + .05, RZ - .5, RZ + .5, STONE2);
  cy(O, 1.9, 6.3, RZ, .75, .06, WHITE); cy(O, 1.9, 6.36, RZ, .5, .9, WHITE); cy(O, 1.9, 6.62, RZ, .505, .12, PINK);
  cy(O, 1.9, 7.2, RZ, .46, .02, BROWN); O.add(TORUS, M4(2.42, 6.8, RZ, .24, .24, .24, 0, Math.PI / 2, 0), WHITE);
  ball(O, 1.9, 7.62, RZ, .16, PINK); ball(O, 1.95, 7.95, RZ + .06, .1, PINK_L);

  // the big 'Café' sign on the fascia (twice the size), with a coffee cup on each side
  const cafeSign = ctx.sign('Café', 10.4, 1.2, '#fff8ef', BROWN);
  cafeSign.position.set(CX, 3.95, EF + .13); root.add(cafeSign);
  const glowSign = new T.Sprite(new T.SpriteMaterial({ map: glowTex, transparent: true, blending: T.AdditiveBlending, depthWrite: false, opacity: .22 }));
  glowSign.scale.set(12, 4.2, 1); glowSign.position.set(CX, 3.95, EF + .3); root.add(glowSign);
  // the cup canvas: a pink cup with a white rim, coffee and steam (used by the round sign and the two cups on the fascia)
  const rs = canvas(256, 256), rg = rs.getContext('2d');
  rg.fillStyle = '#bfe8d6'; rg.fillRect(0, 0, 256, 256); rg.fillStyle = WHITE; rg.beginPath(); rg.arc(128, 128, 118, 0, 7); rg.fill();
  rg.fillStyle = '#ff8dbb'; rg.beginPath(); rg.ellipse(116, 184, 74, 12, 0, 0, 7); rg.fill();         // the saucer
  rg.strokeStyle = '#ff8dbb'; rg.lineWidth = 14; rg.beginPath(); rg.arc(170, 132, 24, -1.5, 1.5); rg.stroke(); // the handle
  rg.fillStyle = '#ff8dbb'; rg.beginPath(); rg.moveTo(70, 100); rg.lineTo(162, 100); rg.lineTo(150, 176); rg.lineTo(82, 176); rg.closePath(); rg.fill(); // the cup
  rg.fillStyle = WHITE; rg.beginPath(); rg.ellipse(116, 100, 46, 11, 0, 0, 7); rg.fill();             // the rim
  rg.fillStyle = BROWN; rg.beginPath(); rg.ellipse(116, 101, 38, 7, 0, 0, 7); rg.fill();              // the coffee
  rg.strokeStyle = WHITE; rg.lineWidth = 7; rg.lineCap = 'round';                                       // steam: three wiggles
  for (const x of [96, 116, 136]) { rg.beginPath(); rg.moveTo(x, 78); rg.quadraticCurveTo(x + 10, 66, x, 52); rg.stroke(); }
  const cupTex = ctx.canvasTex(rs);
  for (const x of [CX - 5.75, CX + 5.75]) {
    const plaque = new T.Mesh(new T.CylinderGeometry(.35, .35, .05, 24).rotateX(Math.PI / 2), new T.MeshLambertMaterial({ map: cupTex }));
    plaque.position.set(x, 3.95, EF + .13); root.add(plaque);
  }
  // the round sign hanging from the wall by the corner
  bx(O, 4.74, 4.86, 2.93, 2.99, Z1, Z1 + .3, WHITE);                       // the arm, from the pier out to the sign
  const roundSign = new T.Mesh(new T.CylinderGeometry(.42, .42, .05, 24).rotateX(Math.PI / 2), new T.MeshLambertMaterial({ map: cupTex }));
  roundSign.position.set(4.8, 2.45, Z1 + .3); root.add(roundSign);
  rod(O, [4.8, 2.93, Z1 + .3], [4.8, 2.87, Z1 + .3], .02, DARK);

  // the awnings over the two big windows: coral and white stripes, sloping out over the terrace
  const AW_A = Math.atan2(.5, 1.2), AW_L = Math.hypot(1.2, .5);
  for (const [a0, a1] of [[-6.6, -2.7], [.7, 4.6]]) {
    const n = 6, sw = (a1 - a0) / n;
    for (let k = 0; k < n; k++) cb(O, a0 + sw * (k + .5), 2.7, Z1 + .6, sw + .01, .05, AW_L, k % 2 ? WHITE : CORAL, AW_A, 0, 0);
  }
  // the flower pots and the A-board on the terrace; the string lights on four posts
  for (const x of [-3.6, 1.9]) { cy(O, x, 0, -77.9, .3, .36, POT); ball(O, x, .5, -77.9, .24, LEAF, .8); ball(O, x + .14, .62, -77.96, .13, '#ff8dbb'); ball(O, x - .12, .66, -77.8, .12, '#ffd34d'); circles.push([x, -77.9, .3]); }
  rod(O, [-8.75, 0, -76.0], [-8.3, 1.05, -76.4], .04, WOOD_D); rod(O, [-7.85, 0, -76.0], [-8.3, 1.05, -76.4], .04, WOOD_D);
  const aboard = ctx.sign('Coffee and cake', .72, .9, '#2f4a40', '#fff6e0', 'Fresh every day');
  aboard.position.set(-8.3, .62, -76.4); aboard.rotation.x = -.12; root.add(aboard);
  circles.push([-8.3, -76.4, .3]);
  for (const [x, z] of [[-9.2, -71.9], [7.2, -71.9], [-9.2, -78.7], [7.2, -78.7]]) { bx(O, x - .04, x + .04, 0, 2.9, z - .04, z + .04, WOOD_D); circles.push([x, z, .15]); }
  // the string lights: wire in the dark, and the bulbs in the glow mesh (lit at night, whether the café is open or not)
  const string = (a, b, sag) => {
    const N = 8, pts = [];
    for (let i = 0; i <= N; i++) { const t = i / N; pts.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t]); }
    for (let i = 0; i < N; i++) rod(O, pts[i], pts[i + 1], .02, DARK);
    for (const p of pts) ball(GLOW, p[0], p[1] - .08, p[2], .08, WARM);
  };
  string([-9.2, 2.9, -71.9], [7.2, 2.9, -71.9], .5); string([-9.2, 2.9, -71.9], [-9.2, 2.9, -78.7], .35); string([7.2, 2.9, -71.9], [7.2, 2.9, -78.7], .35);

  // the parasols: each stands beside its table, and its canopy covers the table and the two chairs
  for (const q of F.TABLES) if (q.out) {
    const px = q.x, pz = q.z + .75, R = 1.5, TAU = Math.PI * 2;
    bx(O, px - .04, px + .04, 0, 2.15, pz - .04, pz + .04, STEEL);
    cy(O, px, 0, pz, .3, .04, STEEL);
    for (let k = 0; k < 24; k++) {
      const a0 = k / 24 * TAU, a1 = (k + 1) / 24 * TAU;
      two(O, [[px, 2.55, pz], [px + R * Math.cos(a0), 2.15, pz + R * Math.sin(a0)], [px + R * Math.cos(a1), 2.15, pz + R * Math.sin(a1)]], k % 2 ? WHITE : CORAL);
    }
    circles.push([px, pz, .12]);
  }
  // the terrace: big stone slabs on grout, and a stone path from the gate to the door
  bx(O, -9.2, 7.2, .02, .03, -78.9, -72.5, GROUT);
  for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) {
    const xa = -9.2 + i * 2.05, za = -78.9 + j * 1.6;
    bx(O, xa + .03, xa + 2.02, .03, .07, za + .03, za + 1.57, (i + j) % 2 ? STONE : STONE2);
  }
  for (let k = 0; k < 9; k++) { const zc = -71.1 - k * .9; bx(O, -2.05, .05, .07, .1, zc - .36, zc + .36, STONE); }
  // the grass, the bushes and the flower beds behind the café
  bx(O, LAND.x0, LAND.x1, 0, .02, LAND.z0, LAND.z1, GRASS);
  const bush = (x, z, r) => { ball(O, x, r * .7, z, r, LEAF, .85); ball(O, x + r * .8, r * .6, z + r * .3, r * .7, LEAF_D, .85); ball(O, x - r * .6, r * .55, z - r * .4, r * .6, LEAF, .85); circles.push([x, z, r * .8]); };
  bush(-9.0, -87.2, .8); bush(-8.9, -85.3, .7); bush(0.5, -89.6, .9); bush(6.6, -86.4, .9); bush(6.9, -89.1, .7); bush(-6.0, -89.7, .7);
  // the white fences: left, from the café's west wall to the bakery's fence; right, from the east wall to the hedge of the mill
  picket(O, -10.2, -84, -6.8, -84);
  picket(O, 4.8, -84, 8.3, -84);
  colliders.push({ x0: -10.2, x1: -6.8, z0: -84.25, z1: -83.75, y0: 0, y1: 2 }, { x0: 4.8, x1: 8.3, z0: -84.25, z1: -83.75, y0: 0, y1: 2 });
  // the colliders of the outside walls, so nobody walks through them
  colliders.push(
    { x0: X0, x1: DOOR.x0, z0: Z1 - W, z1: Z1, y0: 0, y1: 3 }, { x0: DOOR.x1, x1: X1, z0: Z1 - W, z1: Z1, y0: 0, y1: 3 }, // the front, with the windows
    { x0: X0, x1: X0 + W, z0: Z0, z1: Z1, y0: 0, y1: 3 },
    { x0: X0, x1: X1, z0: Z0, z1: Z0 + W, y0: 0, y1: 3 }, { x0: X1 - W, x1: X1, z0: Z0, z1: Z1, y0: 0, y1: 3 }
  );
  // the door: pretty double doors that hold until the café is bought, and a sign on the lintel
  const doorC = { x0: DOOR.x0, x1: DOOR.x1, z0: Z1 - W, z1: Z1, y0: 0, y1: DOOR.h, on: true };
  colliders.push(doorC);

  // ================= THE DOOR (hidden once the café is open)
  const mid = (DOOR.x0 + DOOR.x1) / 2;
  for (const [a, b] of [[DOOR.x0, mid], [mid, DOOR.x1]]) {
    bx(DR, a + .003, b - .003, .005, DOOR.h - .005, FZ - .06, FZ + .06, PINK);
    bx(DR, a + .15, b - .15, 1.35, 2.15, FZ + .06, FZ + .09, '#d9f3ff');     // a panel of glass
    bx(DR, a + .1, b - .1, .05, .3, FZ + .06, FZ + .08, PINK_L);
  }
  bx(DR, mid - .012, mid + .012, .005, DOOR.h - .005, FZ + .06, FZ + .066, "#c9628a"); // the line between the doors
  ball(DR, mid - .12, 1.1, FZ + .12, .04, WHITE); ball(DR, mid + .12, 1.1, FZ + .12, .04, WHITE);
  const doorG = new T.Group(); root.add(doorG);
  doorG.add(new T.Mesh(DR.build(), vcMat));
  const buySign = ctx.sign('Open the café ' + ctx.money(F.COST), 2.5, .5, '#ffe36e', '#5a3a00');
  buySign.position.set(mid, 3.15, Z1 + .05); doorG.add(buySign);
  const closed = ctx.sign('Closed', .5, .3, '#ff8a9e', '#ffffff');              // hangs on the left pier at night
  closed.position.set(-2.7, 2.35, Z1 + .06); root.add(closed);

  // ================= THE INSIDE
  // the floor: wood boards, alternating
  for (let x = IX0, k = 0; x < IX1; x += .6, k++) bx(IN, x, Math.min(x + .6, IX1), 0, .03, IZ0, IZ1, k % 2 ? WOOD : '#e6b67f');
  // the walls: a cream paint, a mint panel under a white rail. Each piece runs from a0 to a1 along the wall and stands on the
  // face f (dir is the side of the room). The paint is a thin slab on the face; the panel is in front of it.
  const wallPiece = (along, a0, a1, y0, y1, f, dir) => {
    const slab = (k0, k1, q0, q1, c) => { const lo = Math.min(k0, k1), hi = Math.max(k0, k1); return along === 'x' ? bx(IN, a0, a1, q0, q1, lo, hi, c) : bx(IN, lo, hi, q0, q1, a0, a1, c); };
    slab(f, f + dir * .02, y0, y1, CREAM);
    if (y0 < 1) {
      slab(f + dir * .02, f + dir * .04, y0, Math.min(y1, 1), MINT);
      if (y1 > 1) slab(f + dir * .04, f + dir * .06, 1, 1.06, WHITE);
    }
  };
  wallPiece('x', IX0, IX1, 0, CEIL, IZ0, 1);                               // back
  wallPiece('z', IZ0, IZ1, 0, CEIL, IX0, 1);                               // left
  wallPiece('z', IZ0, SIDE.z0, 0, CEIL, IX1, -1); wallPiece('z', SIDE.z1, IZ1, 0, CEIL, IX1, -1); // right, round the small window
  wallPiece('z', SIDE.z0, SIDE.z1, 0, SIDE.y0, IX1, -1); wallPiece('z', SIDE.z0, SIDE.z1, SIDE.y1, CEIL, IX1, -1);
  wallPiece('x', IX0, LW.x0, 0, CEIL, IZ1, -1);                            // front, round the two windows and the door
  wallPiece('x', LW.x0, LW.x1, 0, LW.y0, IZ1, -1); wallPiece('x', LW.x0, LW.x1, LW.y1, CEIL, IZ1, -1);
  wallPiece('x', LW.x1, DOOR.x0, 0, CEIL, IZ1, -1); wallPiece('x', DOOR.x0, DOOR.x1, DOOR.h, CEIL, IZ1, -1);
  wallPiece('x', DOOR.x1, RW.x0, 0, CEIL, IZ1, -1);
  wallPiece('x', RW.x0, RW.x1, 0, RW.y0, IZ1, -1); wallPiece('x', RW.x0, RW.x1, RW.y1, CEIL, IZ1, -1);
  wallPiece('x', RW.x1, IX1, 0, CEIL, IZ1, -1);
  // the back wall: a wallpaper of mint and cream stripes, behind everything (the board and the tiles are in front of it)
  const sc = canvas(64, 64), sg = sc.getContext('2d'); sg.fillStyle = CREAM2; sg.fillRect(0, 0, 64, 64); sg.fillStyle = '#d3eee3'; sg.fillRect(0, 0, 32, 64);
  const stripeTex = ctx.canvasTex(sc); stripeTex.wrapS = stripeTex.wrapT = 1000; stripeTex.repeat.set((IX1 - IX0) / .5, 1);
  const stripes = new T.Mesh(new T.PlaneGeometry(IX1 - IX0, CEIL), new T.MeshLambertMaterial({ map: stripeTex }));
  stripes.position.set((IX0 + IX1) / 2, CEIL / 2, IZ0 + .021);
  // the ceiling and two beams
  bx(IN, IX0, IX1, CEIL, CEIL + .02, IZ0, IZ1, CREAM2);
  for (const x of [-2.2, 1.6]) bx(IN, x - .12, x + .12, CEIL - .22, CEIL, IZ0, IZ1, WOOD_D);
  // the window sills inside, each with two pots of flowers
  for (const w of [LW, RW]) {
    bx(IN, w.x0 - .1, w.x1 + .1, w.y0, w.y0 + .05, IZ1 - .35, IZ1 - .02, WOOD_L);
    for (const x of [w.x0 + .5, w.x1 - .5]) { cy(IN, x, w.y0 + .05, IZ1 - .2, .08, .12, POT); ball(IN, x, w.y0 + .28, IZ1 - .2, .1, PINK); }
  }
  // hanging plants from the ceiling, by the two front windows
  const hang = (x, z) => { rod(IN, [x, CEIL, z], [x, 2.62, z], .015, DARK); cy(IN, x, 2.5, z, .13, .12, POT); ball(IN, x, 2.45, z, .18, LEAF, .8); ball(IN, x + .1, 2.35, z + .05, .12, LEAF_D); ball(IN, x - .1, 2.33, z - .06, .12, LEAF); };
  hang(-5.4, -79.9); hang(2.6, -79.9);
  // the bunting: a string of pennants along the top of the left and right walls
  const bunt = (x, z0, z1) => {
    const y = CEIL - .07, N = 9;
    rod(IN, [x, y, z0], [x, y, z1], .015, DARK);
    for (let i = 0; i < N; i++) { const zc = z0 + (i + .5) * (z1 - z0) / N, w = (z1 - z0) / N * .8; two(IN, [[x, y, zc - w / 2], [x, y, zc + w / 2], [x, y - .2, zc]], PENNANT[i % 5]); }
  };
  bunt(IX0 + .04, -87.4, -79.7); bunt(IX1 - .04, -87.4, -79.7);

  // the counter, from x -5.2 to 3.2 at the back, with a pink band on the front
  bx(IN, -5.2, 3.2, 0, 1.0, -87.45, -86.55, WOOD);
  bx(IN, -5.25, 3.25, 1.0, 1.05, -87.5, -86.5, WHITE);
  bx(IN, -5.2, 3.2, .42, .52, -86.55, -86.53, PINK);
  colliders.push({ x0: -5.2, x1: 3.2, z0: -87.45, z1: -86.55, y0: 0, y1: 1.1 });
  // the tiles behind the counter, from the counter top to the menu board (a tile picture on one thin plane)
  const tc = canvas(840, 80), tg2 = tc.getContext('2d');
  for (let c = 0; c < 42; c++) for (let r = 0; r < 4; r++) { tg2.fillStyle = (c + r) % 2 ? MINT : WHITE; tg2.fillRect(c * 20, r * 20, 20, 20); }
  tg2.strokeStyle = '#e8efe9'; tg2.lineWidth = 2; for (let c = 0; c <= 42; c++) { tg2.beginPath(); tg2.moveTo(c * 20, 0); tg2.lineTo(c * 20, 80); tg2.stroke(); }
  const tiles2 = new T.Mesh(new T.PlaneGeometry(8.4, .73), new T.MeshLambertMaterial({ map: ctx.canvasTex(tc) }));
  tiles2.position.set(-1, 1.435, IZ0 + .065); tiles2.rotation.y = 0;

  // the coffee machine, 1.3 m wide and cherry red, with a chrome top rail, two group heads, a steam wand, a drip tray and a gauge.
  // Its corners are round (posts at each corner). A small grinder with a bean hopper stands beside it, on the left.
  const MX0 = -4.2, MX1 = -2.9, MZ0 = -87.28, MZ1 = -86.8, R = .07;
  bx(IN, MX0, MX1, 1.05, 1.62, MZ0 + R, MZ1 - R, RED); bx(IN, MX0 + R, MX1 - R, 1.05, 1.62, MZ0, MZ1, RED);
  for (const x of [MX0 + R, MX1 - R]) for (const z of [MZ0 + R, MZ1 - R]) cy(IN, x, 1.05, z, R, .57, RED);
  bx(IN, MX0 - .02, MX1 + .02, 1.62, 1.68, MZ0, MZ1, STEEL);                                       // the chrome top
  rod(IN, [MX0, 1.8, MZ0 + .08], [MX1, 1.8, MZ0 + .08], .03, STEEL);                               // the rail at the back of the top
  for (const x of [MX0 + .05, MX1 - .05]) rod(IN, [x, 1.68, MZ0 + .08], [x, 1.8, MZ0 + .08], .03, STEEL);
  cy(IN, -3.95, 1.68, -87.0, .07, .12, WHITE); cy(IN, -3.45, 1.68, -87.0, .07, .12, WHITE);      // two cups on the top
  cy(IN, -3.95, 1.68, -87.0, .08, .01, PINK); cy(IN, -3.45, 1.68, -87.0, .08, .01, PINK);
  for (const gx of [-3.9, -3.45]) {
    bx(IN, gx - .08, gx + .08, 1.3, 1.42, MZ1, MZ1 + .14, STEEL);                                  // the group head
    rod(IN, [gx, 1.36, MZ1 + .14], [gx, 1.36, MZ1 + .26], .03, BLACK);                           // the black handle
    rod(IN, [gx - .1, 1.36, MZ1 + .26], [gx + .1, 1.36, MZ1 + .26], .035, BLACK);
  }
  bx(IN, MX0 + .15, MX1 - .15, 1.05, 1.1, MZ1, MZ1 + .16, '#3a3a44');                             // the drip tray on the counter
  IN.add(CYL12, M4(-3.05, 1.5, MZ1 + .01, .085, .03, .085, Math.PI / 2, 0, 0), WHITE);              // the pressure gauge
  IN.add(CYL12, M4(-3.05, 1.5, MZ1 + .02, .095, .01, .095, Math.PI / 2, 0, 0), BLACK);
  rod(IN, [-3.05, 1.5, MZ1 + .03], [-3.01, 1.54, MZ1 + .03], .012, RED);
  rod(IN, [MX0 - .02, 1.35, MZ0 + .25], [MX0 - .14, 1.35, MZ0 + .25], .025, STEEL);                // the steam wand, on the left side
  rod(IN, [MX0 - .14, 1.35, MZ0 + .25], [MX0 - .14, 1.12, MZ0 + .25], .025, STEEL);
  // the grinder beside the machine: a dark base, a bean hopper of pale glass and a red lid
  cy(IN, -4.75, 1.05, -87.0, .14, .32, '#3a3a44'); cy(IN, -4.75, 1.37, -87.0, .1, .3, '#bfe6dc'); cy(IN, -4.75, 1.67, -87.0, .12, .04, RED);
  ball(IN, -4.75, 1.5, -87.0, .05, '#7a4a2a');
  // the cake stand with a glass dome (the dome is glass), a cookie jar, a tip jar and a small plant on the counter
  cy(IN, -1.95, 1.05, -87.0, .2, .02, STEEL, CYL24); cy(IN, -1.95, 1.07, -87.0, .03, .06, STEEL); cy(IN, -1.95, 1.13, -87.0, .2, .02, STEEL, CYL24);
  cy(IN, -1.95, 1.15, -87.0, .15, .07, PINK, CYL24); cy(IN, -1.95, 1.22, -87.0, .1, .07, BROWN, CYL24);
  cy(IN, -1.1, 1.05, -87.0, .12, .26, '#ffd34d'); cy(IN, -1.1, 1.31, -87.0, .13, .04, WHITE); ball(IN, -1.1, 1.38, -87.0, .05, PINK);
  cy(IN, -0.3, 1.05, -87.0, .09, .16, '#cfeee0'); cy(IN, -0.3, 1.21, -87.0, .075, .03, '#ffd34d');
  cy(IN, 2.95, 1.05, -86.6, .09, .08, POT); ball(IN, 2.95, 1.2, -86.6, .12, LEAF, .8); ball(IN, 3.03, 1.28, -86.58, .07, LEAF_D);
  ball(GL, -1.95, 1.13, -87.0, .24, GLASS, .9);                                                   // the glass dome over the cake stand
  // the glass case: a wood base, two shelves, white corner posts. The sweets are made in show()
  bx(IN, CASE_X0, CASE_X1, 1.05, 1.1, CASE_Z0, CASE_Z1, WOOD_L);
  for (const y of LEVEL_Y.slice(1)) bx(IN, CASE_X0, CASE_X1, y - .04, y, CASE_Z0 + .02, CASE_Z1 - .02, WOOD_L);
  for (const x of [CASE_X0, CASE_X1]) for (const z of [CASE_Z0, CASE_Z1]) bx(IN, x - .03, x + .03, 1.05, 2.47, z - .03, z + .03, WHITE);
  bx(IN, CASE_X0, CASE_X1, 2.43, 2.47, CASE_Z0, CASE_Z1, WHITE);
  const gl = (pts) => two(GL, pts, GLASS);
  gl([[CASE_X0, 1.1, CASE_Z1], [CASE_X1, 1.1, CASE_Z1], [CASE_X1, 2.43, CASE_Z1], [CASE_X0, 2.43, CASE_Z1]]);
  gl([[CASE_X0, 1.1, CASE_Z0], [CASE_X1, 1.1, CASE_Z0], [CASE_X1, 2.43, CASE_Z0], [CASE_X0, 2.43, CASE_Z0]]);
  gl([[CASE_X0, 1.1, CASE_Z0], [CASE_X0, 1.1, CASE_Z1], [CASE_X0, 2.43, CASE_Z1], [CASE_X0, 2.43, CASE_Z0]]);
  gl([[CASE_X1, 1.1, CASE_Z0], [CASE_X1, 1.1, CASE_Z1], [CASE_X1, 2.43, CASE_Z1], [CASE_X1, 2.43, CASE_Z0]]);
  gl([[CASE_X0, 2.43, CASE_Z0], [CASE_X1, 2.43, CASE_Z0], [CASE_X1, 2.43, CASE_Z1], [CASE_X0, 2.43, CASE_Z1]]);
  // the till on the right end of the counter
  bx(IN, 2.85, 3.15, 1.05, 1.12, -87.15, -86.8, '#8fa7b5'); bx(IN, 2.88, 3.12, 1.12, 1.36, -87.02, -86.98, '#2f3b45');
  // the menu board on the back wall, over the counter, 3.6 by 1.9 m (its picture is drawn in show)
  const BD = { x0: -5.1, x1: -1.5, y0: 1.85, y1: 3.7 }, BZ = IZ0 + .05;
  bx(IN, BD.x0 - .05, BD.x1 + .05, BD.y0 - .05, BD.y1 + .05, IZ0 + .02, IZ0 + .04, WOOD_D);
  const chalk = new T.Mesh(new T.PlaneGeometry(BD.x1 - BD.x0, BD.y1 - BD.y0), new T.MeshBasicMaterial({}));
  chalk.position.set((BD.x0 + BD.x1) / 2, (BD.y0 + BD.y1) / 2, BZ + .01);
  // the 'Earned back' sign, 1.8 by 1.5 m, on the back wall above the case (its picture is drawn in show)
  const EA = { x0: 2.7, x1: 4.5, y0: 1.95, y1: 3.45 };
  bx(IN, EA.x0 - .05, EA.x1 + .05, EA.y0 - .05, EA.y1 + .05, IZ0 + .02, IZ0 + .04, WOOD_D);
  const earn = new T.Mesh(new T.PlaneGeometry(EA.x1 - EA.x0, EA.y1 - EA.y0), new T.MeshBasicMaterial({}));
  earn.position.set((EA.x0 + EA.x1) / 2, (EA.y0 + EA.y1) / 2, BZ);
  // the clock, a white disc on the wall, with two hands
  IN.add(CYL12, M4(-0.6, 3.05, IZ0 + .03, .26, .04, .26, Math.PI / 2, 0, 0), WHITE);
  rod(IN, [-0.6, 3.05, IZ0 + .06], [-0.6, 3.22, IZ0 + .06], .02, BROWN); rod(IN, [-0.6, 3.05, IZ0 + .06], [-0.45, 3.05, IZ0 + .06], .02, BROWN);
  // a shelf with three cups, left of the board, on the back wall
  bx(IN, -6.6, -5.3, 2.3, 2.34, IZ0 + .02, IZ0 + .35, WOOD_L);
  for (const [x, c] of [[-6.4, WHITE], [-6.0, PINK_L], [-5.6, MINT]]) { cy(IN, x, 2.34, -87.45, .08, .12, c); }
  // the left wall: shelves with jars, cups and a jar of cookies
  const jarC = [PINK, '#b9a6ff', '#ffd34d', '#8fd8b5'];
  for (const y of [1.3, 1.85, 2.4]) {
    bx(IN, IX0, IX0 + .32, y, y + .03, -86.9, -85.4, WOOD_L);
    for (let k = 0; k < 3; k++) { const z = -86.6 + k * .5; if (k === 1) cy(IN, IX0 + .16, y + .03, z, .05, .1, WHITE); else cy(IN, IX0 + .16, y + .03, z, .07, .16, jarC[(k + Math.round(y * 3)) % 4]); }
  }
  // the pictures: a painted landscape on the left wall, a bigger one on the right wall, each in a wood frame
  const painting = (w, h, k) => {
    const c = canvas(w * 100, h * 100), g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, c.height);
    gr.addColorStop(0, ['#cfeefa', '#ffe9d6', '#e6dcff'][k]); gr.addColorStop(1, '#fff6ec'); g.fillStyle = gr; g.fillRect(0, 0, c.width, c.height);
    g.fillStyle = '#ffd34d'; g.beginPath(); g.arc(c.width * .75, c.height * .3, c.height * .16, 0, 7); g.fill();
    g.fillStyle = '#9ad66b'; g.beginPath(); g.moveTo(0, c.height); g.quadraticCurveTo(c.width * .3, c.height * .35, c.width * .6, c.height * .7); g.quadraticCurveTo(c.width * .8, c.height * .5, c.width, c.height * .65); g.lineTo(c.width, c.height); g.closePath(); g.fill();
    for (let i = 0; i < 5; i++) { g.fillStyle = HEARTS[(i + k) % 5]; g.beginPath(); g.arc(c.width * (.15 + i * .15), c.height * .82, c.height * .06, 0, 7); g.fill(); }
    return new T.MeshBasicMaterial({ map: ctx.canvasTex(c) });
  };
  const LP = { z0: -86.7, z1: -85.2, y0: 2.7, y1: 3.35 }, RP = { z0: -86.6, z1: -84.6, y0: 1.75, y1: 2.75 };
  bx(IN, IX0 + .02, IX0 + .05, LP.y0 - .05, LP.y1 + .05, LP.z0 - .05, LP.z1 + .05, WOOD_D);
  const lp = new T.Mesh(new T.PlaneGeometry(LP.z1 - LP.z0, LP.y1 - LP.y0), painting(LP.z1 - LP.z0, LP.y1 - LP.y0, 0));
  lp.position.set(IX0 + .06, (LP.y0 + LP.y1) / 2, (LP.z0 + LP.z1) / 2); lp.rotation.y = Math.PI / 2;
  bx(IN, IX1 - .05, IX1 - .02, RP.y0 - .05, RP.y1 + .05, RP.z0 - .05, RP.z1 + .05, WOOD_D);
  const rp = new T.Mesh(new T.PlaneGeometry(RP.z1 - RP.z0, RP.y1 - RP.y0), painting(RP.z1 - RP.z0, RP.y1 - RP.y0, 1));
  rp.position.set(IX1 - .06, (RP.y0 + RP.y1) / 2, (RP.z0 + RP.z1) / 2); rp.rotation.y = -Math.PI / 2;
  // a small bookshelf on the left wall, by the front, with books; the lane in front of the counter stays clear
  const BS = { x0: IX0, x1: IX0 + .38, z0: -84.9, z1: -83.3, y1: 1.9 }, shelves = [0, .5, 1.0, 1.5, BS.y1];
  bx(IN, BS.x0, BS.x0 + .03, 0, BS.y1, BS.z0, BS.z1, WOOD_D);
  bx(IN, BS.x0, BS.x1, 0, BS.y1, BS.z0, BS.z0 + .03, WOOD_D); bx(IN, BS.x0, BS.x1, 0, BS.y1, BS.z1 - .03, BS.z1, WOOD_D);
  for (const y of shelves) bx(IN, BS.x0, BS.x1, y, y + .03, BS.z0, BS.z1, WOOD_D);
  const bookC = [PINK, '#b9a6ff', '#ffd34d', '#8fd8b5', CORAL, MINT];
  for (let i = 0; i < 4; i++) {
    const y0 = shelves[i] + .03, top = shelves[i + 1] - .03;
    for (let b = 0; b < 4; b++) { const z = BS.z0 + .06 + b * .085, hgt = top - y0 - .06 - (b % 2) * .08; bx(IN, BS.x0 + .05, BS.x0 + .27, y0, y0 + hgt, z, z + .07, bookC[(i + b) % 6]); }
  }
  colliders.push({ x0: BS.x0, x1: BS.x1, z0: BS.z0, z1: BS.z1, y0: 0, y1: BS.y1 });
  // a coat rack by the back right corner
  cy(IN, 4.35, 0, -86.9, .2, .03, WOOD_D); cy(IN, 4.35, 0, -86.9, .025, 1.85, WOOD_D);
  rod(IN, [4.35, 1.85, -86.9], [4.5, 1.8, -86.9], .02, WOOD_D); rod(IN, [4.35, 1.85, -86.9], [4.2, 1.8, -86.9], .02, WOOD_D);
  bx(IN, 4.25, 4.45, 1.2, 1.7, -86.98, -86.82, MINT); ball(IN, 4.35, 1.8, -86.9, .08, PINK);
  circles.push([4.35, -86.9, .22]);
  // a rug at the door, and a small plant by the right window
  bx(IN, -2.6, .6, .035, .05, -80.1, -79.45, '#f6c9d9'); bx(IN, -2.4, .4, .05, .055, -79.95, -79.6, '#ffeaf2');
  plant(-6.3, -80.3); plant(4.4, -80.3);
  function plant(x, z) { cy(IN, x, 0, z, .2, .3, POT); ball(IN, x, .55, z, .2, LEAF, .9); ball(IN, x + .12, .7, z + .05, .14, LEAF_D); ball(IN, x - .1, .62, z - .1, .13, LEAF); circles.push([x, z, .25]); }

  // the tables: a round table, with an empty top and a small doily in the middle; two chairs on either side
  const chair = (M, x, z, tx, c, legC) => {
    const dir = Math.sign(x - tx);
    bx(M, x - .25, x + .25, .44, .48, z - .25, z + .25, c);                                       // seat
    bx(M, x + dir * .22 - .03, x + dir * .22 + .03, .48, 1.0, z - .25, z + .25, c);               // back, on the far side
    for (const [dx, dz] of [[-.2, -.2], [.2, -.2], [-.2, .2], [.2, .2]]) bx(M, x + dx - .03, x + dx + .03, 0, .44, z + dz - .03, z + dz + .03, legC);
    circles.push([x, z, .28]);
  };
  const table = (M, q, topC, legC, chairC) => {
    cy(M, q.x, F.TABLE_H - .06, q.z, F.TABLE_R, .06, topC, CYL24);                                // the top, 24 sides
    cy(M, q.x, 0, q.z, .07, F.TABLE_H - .06, legC, CYL12); cy(M, q.x, 0, q.z, .3, .04, legC);
    cy(M, q.x, F.TABLE_H, q.z, .2, .01, PINK_L, CYL24);                                           // the doily
    for (const s of [-1, 1]) chair(M, q.x + s * F.SEAT, q.z, q.x, chairC, legC);
    circles.push([q.x, q.z, F.TABLE_R]);
  };
  for (const q of F.TABLES) if (!q.out) {
    table(IN, q, WOOD_L, WOOD_D, PINK);
    // a pendant lamp over the table: a bell of pink glass on a rod, and a bulb that glows when the café is open at night
    rod(IN, [q.x, CEIL, q.z], [q.x, 2.98, q.z], .025, DARK);
    const r0 = .16, r1 = .3, h = .26, y0 = 2.72, ring = (r, y) => Array.from({ length: 13 }, (_, k) => [q.x + r * Math.cos(k / 12 * Math.PI * 2), y, q.z + r * Math.sin(k / 12 * Math.PI * 2)]);
    for (let k = 0; k < 12; k++) {
      const a0 = k / 12 * Math.PI * 2, a1 = (k + 1) / 12 * Math.PI * 2;
      two(IN, [[q.x + r1 * Math.cos(a0), y0, q.z + r1 * Math.sin(a0)], [q.x + r1 * Math.cos(a1), y0, q.z + r1 * Math.sin(a1)], [q.x + r0 * Math.cos(a1), y0 + h, q.z + r0 * Math.sin(a1)], [q.x + r0 * Math.cos(a0), y0 + h, q.z + r0 * Math.sin(a0)]], PINK);
    }
    two(IN, [[q.x, y0 + h, q.z], ...ring(r0, y0 + h)], PINK);
    ball(GLOWIN, q.x, y0 + .02, q.z, .1, WARM);
  }
  for (const q of F.TABLES) if (q.out) table(O, q, WHITE, WHITE, MINT);

  // ================= THE MESHES
  const mk = (M, mat) => new T.Mesh(M.build(), mat);
  root.add(mk(O, vcMat)); root.add(mk(GL, glassMat));

  const glowMesh = mk(GLOW, glowMat); root.add(glowMesh);  // the string lights, the warm panes of the windows: lit at night
  const glowIn = mk(GLOWIN, glowMat); root.add(glowIn);    // the pendant bulbs: lit at night, once the café is open
  const IG = new T.Group(); IG.name = 'cafe-inside'; root.add(IG);
  IG.add(mk(IN, inMat));
  IG.add(tiles2, lp, rp, stripes);

  // the sweets in the case: one instanced mesh per kind of sweet (their own geometry), and one tray mesh for the trays under them
  const PG = new T.Group(); IG.add(PG);                   // the sweets and their trays: only drawn when the player is near the case
  const trayMesh = new T.Mesh(new T.BufferGeometry(), vcMat); trayMesh.visible = false; PG.add(trayMesh);
  const sweetMesh = {};
  for (const id of F.pastryIds()) {
    const im = new T.InstancedMesh(sweetGeo(id), vcMat, F.CASE_MAX);
    im.count = 0; im.frustumCulled = false; im.visible = false; PG.add(im); sweetMesh[id] = im;
  }
  IG.add(chalk); IG.add(earn);
  // the steam of the coffee machine: a few soft puffs, one instanced mesh, shown while brewing
  const STEAM = 7, steam = new T.InstancedMesh(BALL, new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .5, depthWrite: false }), STEAM);
  steam.visible = false; steam.frustumCulled = false; root.add(steam);
  const sm = new T.Matrix4(), sp = new T.Vector3(), ss = new T.Vector3(), sq = new T.Quaternion();
  const pilot = new T.Mesh(BALL, new T.MeshBasicMaterial({ color: DARK })); pilot.scale.setScalar(.03); pilot.position.set(-3.5, 1.58, -86.76); root.add(pilot);
  const glowSpr = glowSign;
  let isOpen = false, brewing = false;                     // the state of the café, kept for update()

  // ================= WHAT CHANGES WITH THE SAVE
  function setMesh(mesh, M) { mesh.geometry.dispose(); mesh.geometry = M.build(); mesh.visible = M.p.length > 0; }
  function setTex(mesh, cv) { const t = ctx.canvasTex(cv), old = mesh.material.map; mesh.material.map = t; mesh.material.needsUpdate = true; old?.dispose(); }
  function show(c) {
    // the sweets: up to 30, on three shelves of two rows of five, kinds grouped, each on a white tray
    const list = []; for (const id of F.pastryIds()) for (let k = 0; k < (c.stock[id] || 0) && list.length < F.CASE_MAX; k++) list.push(id);
    const per = {}, runs = [];
    list.forEach((id, s) => {
      const level = Math.floor(s / 10), w = s % 10, row = Math.floor(w / 5), col = w % 5;
      const x = CASE_X0 + .26 + col * .47, z = ROW_Z[row];
      (per[id] ||= []).push(M4(x, LEVEL_Y[level] + .02, z, PASTRY_S, PASTRY_S, PASTRY_S, 0, ((s * 7) % 5 - 2) * .12, 0));
      const last = runs[runs.length - 1];
      if (last && last.id === id && last.level === level && last.row === row) last.to = x;
      else runs.push({ id, level, row, from: x, to: x });
    });
    const TRAY = new Mesher();
    for (const r of runs) bx(TRAY, r.from - .2, r.to + .2, LEVEL_Y[r.level], LEVEL_Y[r.level] + .02, ROW_Z[r.row] - .12, ROW_Z[r.row] + .12, WHITE);
    setMesh(trayMesh, TRAY);
    for (const id of F.pastryIds()) {
      const im = sweetMesh[id], mats = per[id] || [];
      im.count = mats.length; im.visible = mats.length > 0;
      mats.forEach((m, j) => im.setMatrixAt(j, m));
      im.instanceMatrix.needsUpdate = true;
    }
    // the menu board: the pastries and the drinks on the menu, in two columns, with a heart and the price
    const cv = canvas(1520, 800), g = cv.getContext('2d');
    g.fillStyle = '#2f4a40'; g.beginPath(); g.roundRect(0, 0, 1520, 800, 50); g.fill();
    g.fillStyle = '#ffc2dc'; g.font = '700 150px Fredoka, "Trebuchet MS", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Menu', 760, 105);
    const items = [...F.pastryIds(), ...Object.keys(F.DRINKS)].filter(id => F.onMenu(c, id));
    items.forEach((id, i) => {
      const col = i < 8 ? 0 : 1, row = i % 8, x = 60 + col * 720, y = 275 + row * 66;
      heart(g, x + 24, y, 34, HEARTS[i % 5]);
      g.textAlign = 'left'; g.fillStyle = '#fff6e0'; g.font = '600 52px Fredoka, "Trebuchet MS", sans-serif'; g.fillText(F.nameOf(id), x + 62, y);
      g.textAlign = "right"; g.fillStyle = "#ffd34d"; g.fillText(ctx.money(F.priceOf(id)), x + 690, y);
    });
    setTex(chalk, cv);
    // the sign: the money earned against the price, or a gold plaque once the café has paid itself back
    const ec = canvas(600, 500), eg = ec.getContext('2d'), part = Math.min(1, c.earned / F.COST);
    eg.fillStyle = c.gold ? '#f5c542' : '#fff8ef'; eg.fillRect(0, 0, 600, 500);
    eg.strokeStyle = c.gold ? '#b8860b' : '#c79a6a'; eg.lineWidth = 22; eg.strokeRect(11, 11, 578, 478);
    eg.textAlign = 'center'; eg.textBaseline = 'middle'; eg.fillStyle = c.gold ? '#5a3a00' : BROWN;
    if (c.gold) {
      eg.font = '700 84px Fredoka, "Trebuchet MS", sans-serif'; eg.fillText('Paid back!', 300, 170);
      eg.font = '600 46px Fredoka, "Trebuchet MS", sans-serif'; eg.fillText(`${ctx.money(c.earned)} earned`, 300, 290);
      eg.font = '600 40px Fredoka, "Trebuchet MS", sans-serif'; eg.fillText('From now on it’s all profit', 300, 380);
    } else {
      eg.font = '700 70px Fredoka, "Trebuchet MS", sans-serif'; eg.fillText('Earned back', 300, 140);
      eg.font = '600 46px Fredoka, "Trebuchet MS", sans-serif'; eg.fillText(`${ctx.money(c.earned)} of ${ctx.money(F.COST)}`, 300, 240);
      eg.fillStyle = '#f3dcc9'; eg.beginPath(); eg.roundRect(60, 320, 480, 72, 36); eg.fill();
      eg.fillStyle = '#f7a8c4'; eg.beginPath(); eg.roundRect(60, 320, Math.max(72, 480 * part), 72, 36); eg.fill();
    }
    setTex(earn, ec);
  }

  // ================= WHAT YOU CAN DO
  function open(on) { isOpen = !!on; doorC.on = !on; doorG.visible = !on; }
  function brew(on) { brewing = !!on; pilot.material.color.set(brewing ? '#ffb36b' : DARK); steam.visible = brewing; }

  // ================= EVERY FRAME
  function update(dt, t) {
    const nt = Math.max(0, Math.min(1, sky.night)), night = nt > .2;      // 0 day, 1 night
    IG.visible = Math.hypot(P.x - CXM[0], P.z - CXM[1]) < 24;             // the inside is hidden when you're far away
    PG.visible = Math.hypot(P.x - CASE_C[0], P.z - CASE_C[1]) < 12;       // the sweets are drawn only when the player is near the case
    closed.visible = isNight();                                            // 'Closed' hangs at the door at night
    glowMesh.visible = night; glowSpr.visible = night;                     // the string lights, the windows and the sign glow at night, open or not
    glowIn.visible = isOpen && night;                                      // the pendant bulbs, once open and dark
    const e = isOpen ? .05 + .12 * nt : 0;                                 // the inside: dim by day, warm light when open at night
    inMat.emissive.setRGB(e, e * .7, e * .4);
    if (brewing) {
      for (let i = 0; i < STEAM; i++) {
        const f = (t * .35 + i / STEAM) % 1;                                // each puff rises, grows, and starts again
        sp.set(-3.6 + Math.sin(i * 2.1 + t) * .05, 1.9 + f * .45, -86.75); const s = .05 + f * .1; ss.set(s, s * 1.1, s);
        steam.setMatrixAt(i, sm.compose(sp, sq, ss));
      }
      steam.instanceMatrix.needsUpdate = true;
    }
  }
  return { open, show, brew, update };
}
