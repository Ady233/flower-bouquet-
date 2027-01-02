// The café's building: the outside (powder-blue walls, a teal roof, striped awnings, a terrace with parasols, fences and
// string lights) and the inside (wood floor, counter, coffee machine, glass case, menu board, tables and chairs).
// The rules are in f-cafe-data.js. Everything is made here, in a few meshes, so the room stays cheap to draw.
import * as T from '../vendor/three.js';
import { Mesher } from './mesher.js';
import { sweetGeo } from './f-bake.js';
import * as D from './data.js';
import * as F from './f-cafe-data.js';
import { sky, isNight } from './sky.js';

export const MACHINE = [-3.4, 1.2, -87], CASE = [1.5, 1.2, -87]; // the coffee machine and the glass case, both on the counter at the back

// ---- the building. X0..Z1 are the outside of the walls; the inside faces are IX0..IZ1; the front wall is the one at Z1, facing the garden
const { x0: X0, x1: X1, z0: Z0, z1: Z1 } = D.CAFE;        // -7, 5, -88, -79
const W = .35, FZ = Z1 - W / 2, RX = X1 - W / 2;         // wall thickness; the middle of the front wall; the middle of the right wall
const IX0 = X0 + W, IX1 = X1 - W, IZ0 = Z0 + W, IZ1 = Z1 - W; // the inside faces
const H = 3.8, CEIL = 3.6;                                // wall height, and the ceiling inside
const EF = Z1 + .6, EB = Z0 - .6, RZ = (EF + EB) / 2;     // the roof's eaves stick out 60 cm; the ridge is in the middle
const EAVE = 3.85, RIDGE = 6.25;                          // the roof's height at the eaves and at the ridge
const LW = { x0: -6.3, x1: -3, y0: .9, y1: 2.6 }, RW = { x0: 1, x1: 4.3, y0: .9, y1: 2.6 }; // the two big windows at the front
const DOOR = { x0: D.CAFE.door[0], x1: D.CAFE.door[1], h: 2.6 };
const SIDE = { z0: -83.4, z1: -81.8, y0: 1, y1: 2.3 };    // the small window on the right wall
const LAND = D.CAFE_LAND, CX = (X0 + X1) / 2, CXM = [CX, -83.5]; // the middle of the building
const CASE_X0 = .3, CASE_X1 = 2.7, CASE_Z0 = -87.3, CASE_Z1 = -86.7; // the inside of the glass case

// ---- colours: powder-blue boards with white trim, a teal roof, coral and white stripes, pastel inside
const BLUE = '#bfe0f0', WHITE = '#ffffff', TEAL = '#4fa8a0', TEAL_D = '#2f7f78', TEAL_L = '#66bdb4', CORAL = '#ff8a7a';
const GRASS = '#9ad66b', GROUT = '#d8c9ae', STONE = '#f4ecdc', STONE2 = '#e9dcc4', GLASS = '#e2f6ff', WARM = '#ffd28a';
const WOOD = '#d9a56a', WOOD_D = '#a87445', WOOD_L = '#f0d3a0', PINK = '#f7a8c4', PINK_L = '#ffd9e6', MINT = '#a9dcc6', CREAM = '#fff1e1';
const CREAM2 = '#fff8f0', POT = '#d9825a', LEAF = '#5fae4c', LEAF_D = '#4a8f3f', BROWN = '#7a4a2a', DARK = '#6b5a4a', STEEL = '#e3e9ee';

// ---- shared shapes and materials
const BOX = new T.BoxGeometry(1, 1, 1), BALL = new T.IcosahedronGeometry(1, 0), TORUS = new T.TorusGeometry(1, .16, 6, 12);
const CYL12 = new T.CylinderGeometry(1, 1, 1, 12);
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
// A flat shape from points (a fan from the first point), made on both sides so it shows from either side: gables, canopies, glass, lamp shades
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

// A sweet made light for the case: its points are merged on a grid of 5 cm, so a cake has about 300 triangles instead of 1,200.
// Made once per sweet.
const lowCache = {};
function lowSweet(id) {
  if (lowCache[id]) return lowCache[id];
  const g = sweetGeo(id), P = g.attributes.position.array, N = g.attributes.normal.array, C = g.attributes.color.array, I = g.index.array, CELL = .05;
  const cells = new Map(), vid = new Uint32Array(P.length / 3), acc = [];
  for (let v = 0; v < vid.length; v++) {
    const k = Math.floor(P[v * 3] / CELL) + ',' + Math.floor(P[v * 3 + 1] / CELL) + ',' + Math.floor(P[v * 3 + 2] / CELL);
    let c = cells.get(k); if (c === undefined) { c = acc.length; cells.set(k, c); acc.push([0, 0, 0, 0, 0, 0, 0, 0, 0, 0]); }
    vid[v] = c; const a = acc[c];
    for (let q = 0; q < 3; q++) { a[q] += P[v * 3 + q]; a[3 + q] += N[v * 3 + q]; a[6 + q] += C[v * 3 + q]; }
    a[9]++;
  }
  const pos = [], nor = [], col = [], idx = [];
  for (const a of acc) {
    const n = a[9], l = Math.hypot(a[3], a[4], a[5]) || 1;
    pos.push(a[0] / n, a[1] / n, a[2] / n); nor.push(a[3] / l, a[4] / l, a[5] / l); col.push(a[6] / n, a[7] / n, a[8] / n);
  }
  // the stick left over from the flower (it stays thin, close to the middle) is left out: the sweet is the head alone
  const thin = v => Math.hypot(P[v * 3], P[v * 3 + 2]) < .05;
  for (let t = 0; t < I.length; t += 3) {
    if (thin(I[t]) && thin(I[t + 1]) && thin(I[t + 2])) continue;
    const a = vid[I[t]], b = vid[I[t + 1]], c = vid[I[t + 2]]; if (a !== b && b !== c && a !== c) idx.push(a, b, c);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); geo.setAttribute('normal', new T.BufferAttribute(new Float32Array(nor), 3));
  geo.setAttribute('color', new T.BufferAttribute(new Float32Array(col), 3)); geo.setIndex(idx);
  return lowCache[id] = geo;
}

export function makeRoom(ctx, root) {
  const { colliders, circles, P } = ctx;
  const O = new Mesher(), GL = new Mesher(), GLOW = new Mesher(), IN = new Mesher(), DR = new Mesher();
  const vcMat = new T.MeshLambertMaterial({ vertexColors: true });
  const glassMat = new T.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: .3, depthWrite: false, side: T.DoubleSide });
  const inMat = new T.MeshLambertMaterial({ vertexColors: true, emissive: new T.Color(0, 0, 0) }); // the inside glows warm at night, once the café is open
  const glowMat = new T.MeshBasicMaterial({ vertexColors: true });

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

  // the two big windows: white frames, a cross of bars, the glass (by day) and a warm glow (at night, inside)
  for (const w of [LW, RW]) {
    const mx = (w.x0 + w.x1) / 2, my = (w.y0 + w.y1) / 2;
    bx(O, w.x0 - .06, w.x1 + .06, w.y1, w.y1 + .1, Z1, Z1 + .08, WHITE);      // top
    bx(O, w.x0 - .06, w.x1 + .06, w.y0 - .1, w.y0, Z1, Z1 + .08, WHITE);      // sill
    for (const x of [w.x0 - .06, w.x1]) bx(O, x, x + .06, w.y0 - .1, w.y1 + .1, Z1, Z1 + .08, WHITE); // sides
    bx(O, mx - .03, mx + .03, w.y0, w.y1, Z1, Z1 + .05, WHITE);               // the upright bar
    bx(O, w.x0, w.x1, my - .03, my + .03, Z1, Z1 + .05, WHITE);               // the cross bar
    two(GL, [[w.x0, w.y0, FZ], [w.x1, w.y0, FZ], [w.x1, w.y1, FZ], [w.x0, w.y1, FZ]], GLASS);
    two(GLOW, [[w.x0, w.y0, IZ1 - .03], [w.x1, w.y0, IZ1 - .03], [w.x1, w.y1, IZ1 - .03], [w.x0, w.y1, IZ1 - .03]], WARM);
    // a flower box under the window, with a row of flowers. It stands in front of the wall, so the player can't walk into it
    bx(O, w.x0 - .05, w.x1 + .05, .62, .86, Z1 + .08, Z1 + .36, WOOD_D);
    for (let i = 0; i < 9; i++) ball(O, w.x0 + .2 + i * (w.x1 - w.x0 - .4) / 8, .98 + (i % 2) * .05, Z1 + .22, .1, ['#ff8dbb', '#ffffff', '#ffd34d', '#b9a6ff', '#ff9d6b'][i % 5]);
    colliders.push({ x0: w.x0 - .05, x1: w.x1 + .05, z0: Z1 + .08, z1: Z1 + .36, y0: 0, y1: 1.05 });
  }
  // the small window on the right wall: white frame, glass, and a warm glow inside
  bx(O, X1 - .02, X1 + .08, SIDE.y1, SIDE.y1 + .1, SIDE.z0 - .06, SIDE.z1 + .06, WHITE);
  bx(O, X1 - .02, X1 + .08, SIDE.y0 - .1, SIDE.y0, SIDE.z0 - .06, SIDE.z1 + .06, WHITE);
  for (const z of [SIDE.z0 - .06, SIDE.z1]) bx(O, X1 - .02, X1 + .08, SIDE.y0 - .1, SIDE.y1 + .1, z, z + .06, WHITE);
  two(GL, [[RX, SIDE.y0, SIDE.z0], [RX, SIDE.y0, SIDE.z1], [RX, SIDE.y1, SIDE.z1], [RX, SIDE.y1, SIDE.z0]], GLASS);
  two(GLOW, [[IX1 - .03, SIDE.y0, SIDE.z0], [IX1 - .03, SIDE.y0, SIDE.z1], [IX1 - .03, SIDE.y1, SIDE.z1], [IX1 - .03, SIDE.y1, SIDE.z0]], WARM);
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

  // the big sign on the fascia, and the round sign with a coffee cup hanging from the wall by the corner
  const cafeSign = ctx.sign('Café', 5.2, .6, '#fff8ef', BROWN);
  cafeSign.position.set(CX, 3.95, EF + .13); root.add(cafeSign);
  bx(O, 4.74, 4.86, 2.93, 2.99, Z1, Z1 + .3, WHITE);                       // the arm, from the pier out to the sign
  const rs = canvas(256, 256), rg = rs.getContext('2d');
  rg.fillStyle = '#bfe8d6'; rg.fillRect(0, 0, 256, 256); rg.fillStyle = WHITE; rg.beginPath(); rg.arc(128, 128, 118, 0, 7); rg.fill();
  rg.fillStyle = '#ff8dbb'; rg.beginPath(); rg.ellipse(116, 184, 74, 12, 0, 0, 7); rg.fill();         // the saucer
  rg.strokeStyle = '#ff8dbb'; rg.lineWidth = 14; rg.beginPath(); rg.arc(170, 132, 24, -1.5, 1.5); rg.stroke(); // the handle
  rg.fillStyle = '#ff8dbb'; rg.beginPath(); rg.moveTo(70, 100); rg.lineTo(162, 100); rg.lineTo(150, 176); rg.lineTo(82, 176); rg.closePath(); rg.fill(); // the cup
  rg.fillStyle = WHITE; rg.beginPath(); rg.ellipse(116, 100, 46, 11, 0, 0, 7); rg.fill();             // the rim
  rg.fillStyle = BROWN; rg.beginPath(); rg.ellipse(116, 101, 38, 7, 0, 0, 7); rg.fill();              // the coffee
  rg.strokeStyle = WHITE; rg.lineWidth = 7; rg.lineCap = 'round';                                       // steam: three wiggles
  for (const x of [96, 116, 136]) { rg.beginPath(); rg.moveTo(x, 78); rg.quadraticCurveTo(x + 10, 66, x, 52); rg.stroke(); }
  const roundSign = new T.Mesh(new T.CylinderGeometry(.42, .42, .05, 24).rotateX(Math.PI / 2), new T.MeshLambertMaterial({ map: ctx.canvasTex(rs) }));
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
  const string = (a, b, sag) => {             // wire between two posts, sagging a little, with a bulb under each point
    const N = 8, pts = [];
    for (let i = 0; i <= N; i++) { const t = i / N; pts.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t]); }
    for (let i = 0; i < N; i++) rod(O, pts[i], pts[i + 1], .02, DARK);
    for (const p of pts) ball(O, p[0], p[1] - .08, p[2], .06, '#fff1b0');
  };
  string([-9.2, 2.9, -71.9], [7.2, 2.9, -71.9], .5); string([-9.2, 2.9, -71.9], [-9.2, 2.9, -78.7], .35); string([7.2, 2.9, -71.9], [7.2, 2.9, -78.7], .35);

  // the parasols: each stands beside its table, and its canopy covers the table and the two chairs
  for (const q of F.TABLES) if (q.out) {
    const px = q.x, pz = q.z + .75, R = 1.5, TAU = Math.PI * 2;
    bx(O, px - .04, px + .04, 0, 2.15, pz - .04, pz + .04, STEEL);
    cy(O, px, 0, pz, .3, .04, STEEL);
    for (let k = 0; k < 10; k++) {
      const a0 = k / 10 * TAU, a1 = (k + 1) / 10 * TAU;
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
    bx(DR, a + .02, b - .02, .02, DOOR.h - .02, FZ - .06, FZ + .06, PINK);
    bx(DR, a + .15, b - .15, 1.35, 2.15, FZ + .06, FZ + .09, '#d9f3ff');     // a panel of glass
    bx(DR, a + .1, b - .1, .05, .3, FZ + .06, FZ + .08, PINK_L);
  }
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
  // the ceiling and two beams
  bx(IN, IX0, IX1, CEIL, CEIL + .02, IZ0, IZ1, CREAM2);
  for (const x of [-2.2, 1.6]) bx(IN, x - .12, x + .12, CEIL - .22, CEIL, IZ0, IZ1, WOOD_D);
  // the window sills inside, each with two pots of flowers
  for (const w of [LW, RW]) {
    bx(IN, w.x0 - .1, w.x1 + .1, w.y0, w.y0 + .05, IZ1 - .35, IZ1 - .02, WOOD_L);
    for (const x of [w.x0 + .5, w.x1 - .5]) { cy(IN, x, w.y0 + .05, IZ1 - .2, .08, .12, POT); ball(IN, x, w.y0 + .28, IZ1 - .2, .1, PINK); }
  }
  // the counter, from x -5.2 to 3.2 at the back, with a pink band on the front
  bx(IN, -5.2, 3.2, 0, 1.0, -87.45, -86.55, WOOD);
  bx(IN, -5.25, 3.25, 1.0, 1.05, -87.5, -86.5, WHITE);
  bx(IN, -5.2, 3.2, .42, .52, -86.55, -86.53, PINK);
  colliders.push({ x0: -5.2, x1: 3.2, z0: -87.45, z1: -86.55, y0: 0, y1: 1.1 });
  // the coffee machine: a cream body with a chrome top, a pink band, two group heads and a pilot light
  bx(IN, -3.85, -2.95, 1.05, 1.58, -87.3, -86.7, '#fdfcf8'); bx(IN, -3.9, -2.9, 1.58, 1.64, -87.35, -86.65, STEEL);
  cy(IN, -3.75, 1.64, -87.1, .1, .24, STEEL); cy(IN, -3.05, 1.64, -87.1, .1, .24, STEEL);  // two chrome boilers at the back
  bx(IN, -3.7, -3.1, 1.64, 1.72, -86.95, -86.75, STEEL); cy(IN, -3.4, 1.72, -86.85, .05, .06, PINK); // the cup warmer
  bx(IN, -3.8, -3.0, 1.18, 1.3, -86.72, -86.68, PINK);
  for (const x of [-3.7, -3.1]) bx(IN, x - .1, x + .1, 1.2, 1.3, -86.88, -86.7, STEEL);
  rod(IN, [-3.4, 1.62, -86.8], [-3.4, 1.35, -86.62], .02, STEEL);
  // the cups by the machine: a tower of three on a saucer, and a pink one beside it
  cy(IN, -4.6, 1.05, -87.1, .11, .02, WHITE);
  for (let k = 0; k < 3; k++) cy(IN, -4.6, 1.07 + k * .1, -87.1, .06, .1, WHITE);
  cy(IN, -4.6, 1.05, -86.9, .1, .02, PINK); cy(IN, -4.6, 1.07, -86.9, .06, .1, PINK);
  // the glass case: a wood base, two shelves, white corner posts. The sweets are made in the pastry mesh (show)
  bx(IN, CASE_X0, CASE_X1, 1.05, 1.1, CASE_Z0, CASE_Z1, WOOD_L);
  bx(IN, CASE_X0, CASE_X1, 1.72, 1.75, CASE_Z0 + .02, CASE_Z1 - .02, WOOD_L);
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
  // the menu board on the back wall, over the counter (its picture is drawn in show)
  bx(IN, -5.95, -1.45, 2.05, 3.45, IZ0 + .02, IZ0 + .04, WOOD_D);
  const chalk = new T.Mesh(new T.PlaneGeometry(4.4, 1.3), new T.MeshBasicMaterial({}));
  chalk.position.set(-3.7, 2.75, IZ0 + .06);
  // the sign next to the counter: 'Earned back' and a bar (or a gold plaque once it is paid back)
  const earn = new T.Mesh(new T.PlaneGeometry(1.2, 1), new T.MeshBasicMaterial({}));
  earn.position.set(3.9, 1.85, IZ0 + .05);
  // the clock above the sign: a white disc on the wall, with two hands
  IN.add(CYL12, M4(3.9, 2.85, IZ0 + .03, .26, .04, .26, Math.PI / 2, 0, 0), WHITE);
  rod(IN, [3.9, 2.85, IZ0 + .06], [3.9, 3.05, IZ0 + .06], .02, BROWN); rod(IN, [3.9, 2.85, IZ0 + .06], [4.05, 2.85, IZ0 + .06], .02, BROWN);
  // the left wall: shelves with jars, cups and a jar of cookies; the right wall: a picture
  const jarC = [PINK, '#b9a6ff', '#ffd34d', '#8fd8b5'];
  for (const y of [1.3, 1.85, 2.4]) {
    bx(IN, IX0, IX0 + .32, y, y + .03, -86.9, -85.4, WOOD_L);
    for (let k = 0; k < 3; k++) { const z = -86.6 + k * .5; if (k === 1) cy(IN, IX0 + .16, y + .03, z, .05, .1, WHITE); else cy(IN, IX0 + .16, y + .03, z, .07, .16, jarC[(k + Math.round(y * 3)) % 4]); }
  }
  bx(IN, IX0 + .02, IX0 + .04, 2.7, 3.3, -86.4, -85.3, WOOD_D);            // a small picture on the left wall, above the shelves
  bx(IN, IX0 + .05, IX0 + .06, 2.76, 3.24, -86.34, -85.36, MINT);
  ball(IN, IX0 + .06, 3.0, -85.85, .12, '#ffd34d');
  bx(IN, IX1 - .04, IX1 - .02, 1.8, 2.6, -86.1, -84.9, WOOD_D);
  bx(IN, IX1 - .06, IX1 - .04, 1.88, 2.52, -86.02, -84.98, PINK_L);
  ball(IN, IX1 - .07, 2.3, -85.5, .12, '#ffd34d'); bx(IN, IX1 - .07, IX1 - .05, 1.9, 2.05, -85.9, -85.1, MINT);
  // plants: a pot and three leaf balls, at the front corners
  const plant = (x, z) => { cy(IN, x, 0, z, .2, .3, POT); ball(IN, x, .55, z, .2, LEAF, .9); ball(IN, x + .12, .7, z + .05, .14, LEAF_D); ball(IN, x - .1, .62, z - .1, .13, LEAF); circles.push([x, z, .25]); };
  plant(-6.3, -80.3); plant(4.4, -80.3);

  // the tables: a round table, with an empty top and a small doily in the middle; two chairs on either side
  const chair = (M, x, z, tx, c, legC) => {
    const dir = Math.sign(x - tx);
    bx(M, x - .25, x + .25, .44, .48, z - .25, z + .25, c);                                       // seat
    bx(M, x + dir * .22 - .03, x + dir * .22 + .03, .48, 1.0, z - .25, z + .25, c);               // back, on the far side
    for (const [dx, dz] of [[-.2, -.2], [.2, -.2], [-.2, .2], [.2, .2]]) bx(M, x + dx - .03, x + dx + .03, 0, .44, z + dz - .03, z + dz + .03, legC);
    circles.push([x, z, .28]);
  };
  const table = (M, q, topC, legC, chairC) => {
    cy(M, q.x, F.TABLE_H - .06, q.z, F.TABLE_R, .06, topC);
    cy(M, q.x, 0, q.z, .07, F.TABLE_H - .06, legC, CYL12); cy(M, q.x, 0, q.z, .3, .04, legC);
    cy(M, q.x, F.TABLE_H, q.z, .2, .01, PINK_L, CYL12);                                           // the doily
    for (const s of [-1, 1]) chair(M, q.x + s * F.SEAT, q.z, q.x, chairC, legC);
    circles.push([q.x, q.z, F.TABLE_R]);
  };
  for (const q of F.TABLES) if (!q.out) {
    table(IN, q, WOOD_L, WOOD_D, PINK);
    // a pendant lamp over the table: a bell of pink glass on a rod, and a bulb that glows at night
    rod(IN, [q.x, CEIL, q.z], [q.x, 2.98, q.z], .025, DARK);
    const r0 = .16, r1 = .3, h = .26, y0 = 2.72, ring = (r, y) => Array.from({ length: 13 }, (_, k) => [q.x + r * Math.cos(k / 12 * Math.PI * 2), y, q.z + r * Math.sin(k / 12 * Math.PI * 2)]);
    for (let k = 0; k < 12; k++) {
      const a0 = k / 12 * Math.PI * 2, a1 = (k + 1) / 12 * Math.PI * 2;
      two(IN, [[q.x + r1 * Math.cos(a0), y0, q.z + r1 * Math.sin(a0)], [q.x + r1 * Math.cos(a1), y0, q.z + r1 * Math.sin(a1)], [q.x + r0 * Math.cos(a1), y0 + h, q.z + r0 * Math.sin(a1)], [q.x + r0 * Math.cos(a0), y0 + h, q.z + r0 * Math.sin(a0)]], PINK);
    }
    two(IN, [[q.x, y0 + h, q.z], ...ring(r0, y0 + h)], PINK);
    ball(GLOW, q.x, y0 + .02, q.z, .1, '#ffe9b0');
  }
  for (const q of F.TABLES) if (q.out) table(O, q, WHITE, WHITE, MINT);

  // ================= THE MESHES
  const mk = (M, mat) => new T.Mesh(M.build(), mat);
  root.add(mk(O, vcMat)); root.add(mk(GL, glassMat));
  const glowMesh = mk(GLOW, glowMat); root.add(glowMesh);  // the warm windows and lamps: only shown at night
  const IG = new T.Group(); IG.name = 'cafe-inside'; root.add(IG);
  IG.add(mk(IN, inMat));

  // the sweets in the case, and the menu board and the earned sign: rebuilt in show()
  const pastries = new T.Mesh(new T.BufferGeometry(), vcMat); pastries.visible = false; IG.add(pastries);
  IG.add(chalk); IG.add(earn);
  // the steam of the coffee machine: a few soft puffs, one instanced mesh, shown while brewing
  const STEAM = 7, steam = new T.InstancedMesh(BALL, new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .5, depthWrite: false }), STEAM);
  steam.visible = false; root.add(steam);
  const sm = new T.Matrix4(), sp = new T.Vector3(), ss = new T.Vector3(), sq = new T.Quaternion();
  const pilot = new T.Mesh(BALL, new T.MeshBasicMaterial({ color: DARK })); pilot.scale.setScalar(.03); pilot.position.set(-3.4, 1.5, -86.66); root.add(pilot);
  let isOpen = false, brewing = false;                     // the state of the café, kept for update()

  // ================= WHAT CHANGES WITH THE SAVE
  // the sweets in the case: up to 30, two levels of two rows of eight
  function setMesh(mesh, M) { mesh.geometry.dispose(); mesh.geometry = M.build(); mesh.visible = M.p.length > 0; }
  function show(c) {
    const list = []; for (const id of F.pastryIds()) for (let k = 0; k < (c.stock[id] || 0) && list.length < F.CASE_MAX; k++) list.push(id);
    const PM = new Mesher();
    list.forEach((id, s) => {
      const level = Math.floor(s / 16), w = s % 16, row = Math.floor(w / 8), col = w % 8;
      PM.add(lowSweet(id), M4(CASE_X0 + .16 + col * .29, [1.1, 1.75][level], row ? -86.86 : -87.14, 1, 1, 1, 0, (s * 2.4) % 6.3, 0));
    });
    setMesh(pastries, PM);
    // the menu board: the pastries and the drinks that are on the menu, in two columns, with their prices
    const cv = canvas(1760, 560), g = cv.getContext('2d');
    g.fillStyle = '#2f4a40'; g.beginPath(); g.roundRect(0, 0, 1760, 560, 40); g.fill();
    g.fillStyle = '#ffc2dc'; g.font = '700 96px Fredoka, "Trebuchet MS", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Menu', 880, 88);
    const items = [...F.pastryIds(), ...Object.keys(F.DRINKS)].filter(id => F.onMenu(c, id));
    items.forEach((id, i) => {
      const x = 110 + (i < 8 ? 0 : 860), y = 200 + (i % 8) * 46;
      g.textAlign = 'left'; g.fillStyle = '#fff6e0'; g.font = '600 38px Fredoka, "Trebuchet MS", sans-serif'; g.fillText(F.nameOf(id), x, y);
      g.textAlign = 'right'; g.fillStyle = '#ffd34d'; g.fillText(ctx.money(F.priceOf(id)), x + 720, y);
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
  function setTex(mesh, cv) { const t = ctx.canvasTex(cv), old = mesh.material.map; mesh.material.map = t; mesh.material.needsUpdate = true; old?.dispose(); }

  // ================= WHAT YOU CAN DO
  function open(on) { isOpen = !!on; doorC.on = !on; doorG.visible = !on; }
  function brew(on) { brewing = !!on; pilot.material.color.set(brewing ? '#ffb36b' : DARK); steam.visible = brewing; }

  // ================= EVERY FRAME
  function update(dt, t) {
    const nt = Math.max(0, Math.min(1, sky.night));                         // 0 day, 1 night
    IG.visible = Math.hypot(P.x - CXM[0], P.z - CXM[1]) < 24;            // the inside is hidden when you're far away
    closed.visible = isNight();                                              // 'Closed' hangs at the door at night
    glowMesh.visible = isOpen && nt > .2;                                    // the warm windows and lamps, once open and dark
    const e = isOpen ? .05 + .12 * nt : 0;                                   // the inside: dim by day, warm light when open at night
    inMat.emissive.setRGB(e, e * .7, e * .4);
    if (brewing) {
      for (let i = 0; i < STEAM; i++) {
        const f = (t * .35 + i / STEAM) % 1;                                  // each puff rises, grows, and starts again
        sp.set(-3.4 + Math.sin(i * 2.1 + t) * .05, 1.8 + f * .45, -86.9); const s = .05 + f * .1; ss.set(s, s * 1.1, s);
        steam.setMatrixAt(i, sm.compose(sp, sq, ss));
      }
      steam.instanceMatrix.needsUpdate = true;
    }
  }
  return { open, show, brew, update };
}
