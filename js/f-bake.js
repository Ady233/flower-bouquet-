// The bakery behind the garden's back fence on the left: a cosy house with a brick oven, a wheat field, a little yard and a shop window.
// Flour comes from the field, eggs and milk from the farm, chocolate from the factory. The rules are in f-bake-data.js. See FEATURES.md.
import * as T from '../vendor/three.js';
import { Mesher, merge } from './mesher.js';
import { GEO_FAR, lyingFlowers } from './flowers3d.js';
import * as D from './data.js';
import { sky } from './sky.js';
import { hudRow } from './hudrow.js';
import * as F from './f-bake-data.js';

export const css = `
.bk-row { display: none; align-items: center; gap: 10px; background: rgba(255,255,255,.92); border-radius: 99px; padding: 5px 13px; font: 600 15px Fredoka, "Trebuchet MS", sans-serif; color: #5a3a1a; box-shadow: 0 2px 6px rgba(0,0,0,.15); }
.bk-row.on { display: flex; }
.bk-row span { display: flex; align-items: center; gap: 4px; }
.bk-row svg { width: 20px; height: 20px; }
.bk { display: grid; gap: 8px; width: 100%; max-width: 860px; margin: 0 auto; text-align: left; }
.bk-tabs { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
.bk-tab { font: inherit; font-size: 22px; font-weight: 800; padding: 8px 2px; border-radius: 16px; border: 3px solid #f4c6d8; background: #fff; color: #7a3b5a; }
.bk-tab.on { background: #f7a8c4; border-color: #e98ab0; color: #fff; }
.bk-grid { display: grid; grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr); gap: 8px; align-items: start; }
.bk-kinds { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px; }
.bk-kind { display: grid; justify-items: center; gap: 2px; padding: 6px 4px; min-height: 96px; border-radius: 14px; border: 2px solid #f0d2b8; background: #fff; font: inherit; color: inherit; }
.bk-kind.on { border-color: #e98ab0; background: #fdeaf2; }
.bk-kind img { width: 56px; height: 56px; }
.bk-kind b { font-size: 14px; line-height: 1.1; text-align: center; }
.bk-kind span { font-size: 13px; opacity: .85; }
.bk-need { display: flex; align-items: center; gap: 8px; min-height: 30px; font-size: 16px; }
.bk-need.ok { color: #2f7a43; }
.bk-need.no { color: #b00040; font-weight: 700; }
.bk-need small { font-size: 13px; opacity: .85; }
.bk-ic { width: 24px; height: 24px; flex: none; }
.bk-warn { margin: 0; color: #b00040; font-weight: 700; }
.bk-bundle { margin: 0; font-size: 16px; font-weight: 600; color: #7a3b5a; text-align: center; }
.bk-round { width: 112px; height: 112px; margin: 0 auto 6px; border-radius: 50%; overflow: hidden; position: relative; border: 4px solid #fff; box-shadow: 0 4px 14px rgba(90, 40, 60, .25); background: #fff3e6; }
.bk-rise { position: absolute; inset: 0; transition: transform .25s linear; }
.bk-rise img { width: 100%; height: 100%; }
.bk-bar { height: 16px; border-radius: 8px; border: 2px solid #fff; background: #fbe3ec; overflow: hidden; margin-top: 6px; }
.bk-bar i { display: block; height: 100%; width: 0; background: linear-gradient(90deg, #f7a8c4, #e98ab0); }
.bk-tray { display: flex; flex-wrap: wrap; gap: 4px; justify-content: center; }
.bk-tray img { width: 44px; height: 44px; }
.bk-busy { text-align: center; }
.bk-busy p { margin: 4px 0 0; font-size: 15px; }
/* A short screen (phone sideways): smaller pictures and buttons, so everything fits */
@media (max-height: 460px) {
  .bk-tab { font-size: 18px; padding: 4px; }
  .bk-kind { min-height: 70px; padding: 3px 2px; }
  .bk-kind img { width: 40px; height: 40px; }
  .bk-round { width: 78px; height: 78px; margin-bottom: 2px; }
  .bk-need { min-height: 24px; font-size: 15px; }
  .bk-grid .box { padding: 8px 10px; }
  .bk-bundle { font-size: 14px; }
}
@media (orientation: portrait) {
  .bk-grid { grid-template-columns: 1fr; }
}`;

// The little pictures of the ingredients, as SVG for the pages and the row at the top of the screen.
const FLOUR_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 8 Q12 4 18 8 L19 20 Q12 22 5 20 Z" fill="#fff8ec" stroke="#c9ad82" stroke-width="1.4"/><path d="M8 4 h8 v4 h-8z" fill="#d9bc8f"/></svg>';
const EGG_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3c3.6 0 6.5 5 6.5 9.5S16 21 12 21s-6.5-3.3-6.5-8.5S8.4 3 12 3z" fill="#fff7ea" stroke="#d9b98a" stroke-width="1.4"/></svg>';
const MILK_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 2h6v3l2 3v12a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V8l2-3z" fill="#fff" stroke="#5aa6d8" stroke-width="1.6"/><path d="M7.5 12h9v8.5h-9z" fill="#bfe3ff"/></svg>';
const CHOCO_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="3" fill="#7b4a2a"/><path d="M4 12h16M12 4v16" stroke="#5a3420" stroke-width="1.4"/></svg>';
const ICON_OF = { flour: FLOUR_SVG, eggs: EGG_SVG, milk: MILK_SVG, choco: CHOCO_SVG };
const WORDS = { flour: 'Flour', eggs: 'Eggs', milk: 'Milk', choco: 'Chocolates' };
const SORT_NAME = { muffin: 'Muffins', cake: 'Cakes', pastry: 'Pastries' };
const secs = t => `${Math.max(0, Math.ceil(t))} s`;

// ---- the shapes, made once. Each one is put in a mesh with a matrix and a colour.
const BOX = new T.BoxGeometry(1, 1, 1);
const CYL = { 6: new T.CylinderGeometry(1, 1, 1, 6), 10: new T.CylinderGeometry(1, 1, 1, 10), 14: new T.CylinderGeometry(1, 1, 1, 14) };
const CYL_OPEN = new T.CylinderGeometry(1, 1, 1, 12, 1, true);
const CONE = new T.ConeGeometry(1, 1, 12);
const BALL = new T.IcosahedronGeometry(1, 0);
const RING = new T.TorusGeometry(1, .12, 6, 12);
const M4 = (x, y, z, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) => new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), new T.Vector3(sx, sy, sz));
// A box by its middle, optionally turned.
const cb = (M, x, y, z, w, h, d, c, rx = 0, ry = 0, rz = 0) => M.add(BOX, M4(x, y, z, w, h, d, rx, ry, rz), c);
// A cylinder standing on y (y is its bottom), radius r.
const cy = (M, x, y, z, r, h, c, seg = 10) => M.add(CYL[seg], M4(x, y + h / 2, z, r, h, r), c);
// A ball: radius r, squashed by sy.
const ball = (M, x, y, z, r, c, sy = 1) => M.add(BALL, M4(x, y, z, r, r * sy, r), c);
// A thin rod from a to b.
const rod = (M, a, b, th, c) => {
  const d = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), len = d.length();
  const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(1, 0, 0), d.clone().normalize());
  M.add(BOX, new T.Matrix4().compose(new T.Vector3((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), q, new T.Vector3(len, th, th)), c);
};
// A flat polygon (a fan from its first point), seen from both sides: gables, glass, pennants.
function poly(M, pts, c, n = [0, 0, 1]) {
  const g = new T.BufferGeometry(), p = [], nn = [], idx = [];
  for (const q of pts) { p.push(...q); nn.push(...n); }
  for (let i = 1; i < pts.length - 1; i++) idx.push(0, i, i + 1);
  g.setAttribute('position', new T.BufferAttribute(new Float32Array(p), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(nn), 3)); g.setIndex(idx);
  M.add(g, undefined, c);
}
// Quads with texture coordinates: the roof tiles and the sign on the fascia.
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
// A picket fence from (x0, z0) to (x1, z1), either along x or along z: posts every 2 m with pink caps, two rails, pickets every 26 cm.
function picketLine(M, x0, z0, x1, z1) {
  const along = Math.abs(x1 - x0) > Math.abs(z1 - z0), L = along ? Math.abs(x1 - x0) : Math.abs(z1 - z0);
  const ux = along ? Math.sign(x1 - x0) : 0, uz = along ? 0 : Math.sign(z1 - z0), mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
  for (const y of [.3, .66]) cb(M, mx, y, mz, along ? L : .05, .06, along ? .05 : L, '#fff6f9');
  for (let t = 0; t <= L + .01; t += 2) { const x = x0 + ux * Math.min(t, L), z = z0 + uz * Math.min(t, L); cb(M, x, .5, z, .14, 1, .14, '#ffffff'); cb(M, x, 1, z, .2, .08, .2, '#f7a8c4'); }
  for (let t = .13; t < L - .05; t += .26) cb(M, x0 + ux * t, .5, z0 + uz * t, along ? .09 : .03, .7, along ? .03 : .09, '#ffffff');
}

// A sweet without its stick: the stick is the part of the flower below its head (under 0.458 m), so those triangles are dropped.
// The head then stands on y 0, so a cake can sit on a shelf. Made once per sweet.
const sweetCache = {};
export function sweetGeo(id) {
  if (sweetCache[id]) return sweetCache[id];
  const g = GEO_FAR[id], P = g.attributes.position.array, N = g.attributes.normal.array, C = g.attributes.color.array, I = g.index.array;
  const map = new Map(), pos = [], nor = [], col = [], idx = [];
  const head = g.userData.head; // the stick's vertices come after the head's, so a triangle from there is stick
  for (let t = 0; t < I.length; t += 3) {
    const top = Math.max(P[I[t] * 3 + 1], P[I[t + 1] * 3 + 1], P[I[t + 2] * 3 + 1]), low = Math.min(P[I[t] * 3 + 1], P[I[t + 1] * 3 + 1], P[I[t + 2] * 3 + 1]);
    if (top < .458) continue;
    if (I[t] >= head && low < .458) continue; // stick that reaches below the cut: gone, so no stub under the plate
    for (let k = 0; k < 3; k++) {
      const v = I[t + k];
      let m = map.get(v);
      if (m === undefined) { m = pos.length / 3; map.set(v, m); pos.push(P[v * 3], P[v * 3 + 1] - .458, P[v * 3 + 2]); nor.push(N[v * 3], N[v * 3 + 1], N[v * 3 + 2]); col.push(C[v * 3], C[v * 3 + 1], C[v * 3 + 2]); }
      idx.push(m);
    }
  }
  // The head leans, so its lowest edge may be under the cut: lift the whole sweet so that edge rests on the plate.
  let low = Infinity; for (let i = 1; i < pos.length; i += 3) low = Math.min(low, pos[i]); for (let i = 1; i < pos.length; i += 3) pos[i] -= low;
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); geo.setAttribute('normal', new T.BufferAttribute(new Float32Array(nor), 3));
  geo.setAttribute('color', new T.BufferAttribute(new Float32Array(col), 3)); geo.setIndex(idx);
  return sweetCache[id] = geo;
}
// One sweet, standing on y with scale sc, added to a Mesher.
const sweetAt = (M, id, x, y, z, sc = 1, ry = 0) => M.add(sweetGeo(id), M4(x, y, z, sc, sc, sc, 0, ry, 0));

// ---- the colours: cream walls, timber, pink and mint, brick and stone
const CREAM = '#fff3dd', CREAM2 = '#f8e4c4', TIMBER = '#8a5a3a', TIMBER_L = '#b98a60', MINT = '#bfe8d6', PINK = '#f7a8c4', PINK_D = '#e98ab0', WHITE = '#ffffff';
const BRICK = '#b5573f', WOOD = '#d9a56a', WOOD_D = '#a87445', WOOD_L = '#f0d3a0', STONE = '#eadfca', STONE_D = '#d8c8ad', GRASS = '#9ad66b', GRASS_D = '#86cf60';
const COPPER = '#c0793f', COPPER_D = '#9a5a2a', STEEL = '#e9eef2', IRON = '#4a3b3a', SACK = '#f4ead2', TILE = '#b8583c', TILE_D = '#9c4630';
const WHEAT_C = { stub: new T.Color('#d8c088'), green: new T.Color('#8fc15a'), gold: new T.Color('#f2c14e') };

let vcMat = null;
const vc = () => vcMat || (vcMat = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }));

export function make(ctx) {
  const root = new T.Group();
  root.name = 'bakery';
  ctx.scene.add(root);
  const B = D.BAKERY, LAND = D.BAKERY_LAND;
  const x0 = B.x0, x1 = B.x1, z0 = B.z0, z1 = B.z1;               // the house, from outside: 12 wide, 10 deep
  const CX = (x0 + x1) / 2, CZ = (z0 + z1) / 2;                   // its middle
  const IN = { x0: x0 + .35, x1: x1 - .35, z0: z0 + .35, z1: z1 - .35 };   // inside the walls
  const st = () => ctx.S.extra.bake;                                // read fresh: a backup can replace the save
  const farmOf = () => ctx.S.extra.farm || { milk: 0, beans: 0, eggs: 0 };
  const inLand = (x, z) => x > LAND.x0 && x < LAND.x1 && z > LAND.z0 && z < LAND.z1;
  const WALL_H = 3.8, ROOF_Y = 3.7, RIDGE_Y = 7, RIDGE_Z = CZ, EAVE_F = z1 + .5, EAVE_B = z0 - .5;
  const DOOR = { x0: -21.3, x1: -18.7, h: 2.6 }, WIN = { x0: -18.3, x1: -14.6, y0: .9, y1: 2.6 }, LWIN = { x0: -25.2, x1: -22.3, y0: 1, y1: 2.5 };
  const colliders = ctx.colliders, circles = ctx.circles;

  // ================= THE OUTSIDE: one static mesh for the house, the yard, the field and the fence
  const O = new Mesher(), GL = new Mesher(), GLOW = new Mesher(), WINL = new Mesher(), WINF = new Mesher(); // WINF: the shop windows, which you can look through by day
  const wall = (xa, xb, ya, yb) => cb(O, (xa + xb) / 2, (ya + yb) / 2, z1 - .175, xb - xa, yb - ya, .35, CREAM);
  // back, left and right walls are whole
  cb(O, CX, WALL_H / 2, z0 + .175, x1 - x0, WALL_H, .35, CREAM);
  cb(O, x0 + .175, WALL_H / 2, CZ, .35, WALL_H, z1 - z0, CREAM);
  cb(O, x1 - .175, WALL_H / 2, CZ, .35, WALL_H, z1 - z0, CREAM);
  // the front wall, with the door and the two windows cut out of it
  wall(x0, LWIN.x0, 0, WALL_H); wall(LWIN.x0, LWIN.x1, 0, LWIN.y0); wall(LWIN.x0, LWIN.x1, LWIN.y1, WALL_H);
  wall(LWIN.x1, DOOR.x0, 0, WALL_H); wall(DOOR.x1, WIN.x0, 0, WALL_H);
  wall(WIN.x0, WIN.x1, 0, WIN.y0); wall(WIN.x0, WIN.x1, WIN.y1, WALL_H); wall(WIN.x1, x1, 0, WALL_H);
  wall(DOOR.x0, DOOR.x1, DOOR.h, WALL_H);                           // the lintel over the door
  // timber beams and posts on the front, mint boards at the bottom
  const FZ = z1 + .04;
  cb(O, CX, 2.62, FZ, x1 - x0, .16, .08, TIMBER); cb(O, CX, 3.6, FZ, x1 - x0, .12, .08, TIMBER);
  for (const x of [x0 + .1, LWIN.x0 - .1, DOOR.x0 - .1, DOOR.x1 + .1, WIN.x0 - .1, WIN.x1 + .1, x1 - .1]) cb(O, x, 1.9, FZ, .18, 3.8, .08, TIMBER);
  for (const [a, b] of [[x0, DOOR.x0], [DOOR.x1, x1]]) cb(O, (a + b) / 2, .22, FZ, b - a, .44, .08, MINT);
  cb(O, CX, .22, z0 - .04, x1 - x0, .44, .08, MINT);
  // the window frames and the window glass
  for (const [w, y0, y1] of [[LWIN, LWIN.y0, LWIN.y1], [WIN, WIN.y0, WIN.y1]]) {
    const xc = (w.x0 + w.x1) / 2, yc = (y0 + y1) / 2, fz = z1 + .05;
    cb(O, xc, y0, fz, w.x1 - w.x0 + .2, .1, .1, WHITE); cb(O, xc, y1, fz, w.x1 - w.x0 + .2, .1, .1, WHITE);
    cb(O, w.x0, yc, fz, .1, y1 - y0, .1, WHITE); cb(O, w.x1, yc, fz, .1, y1 - y0, .1, WHITE);
    cb(O, xc, yc, fz, .06, y1 - y0, .06, WHITE); cb(O, xc, yc, fz, w.x1 - w.x0, .06, .06, WHITE);
    poly(GL, [[w.x0, y0, z1 - .17], [w.x1, y0, z1 - .17], [w.x1, y1, z1 - .17], [w.x0, y1, z1 - .17]], '#d9f3ff');
    poly(WINF, [[w.x0, y0, z1 - .2], [w.x1, y0, z1 - .2], [w.x1, y1, z1 - .2], [w.x0, y1, z1 - .2]], '#7fb0c8');   // inside the window: blue by day, warm at night
  }
  // window boxes with flowers under each window
  const boxWithFlowers = (xa, xb) => {
    cb(O, (xa + xb) / 2, .78, z1 + .2, xb - xa, .22, .4, TIMBER_L);
    const n = Math.round((xb - xa) / .42);
    for (let i = 0; i < n; i++) ball(O, xa + .25 + i * (xb - xa - .5) / Math.max(1, n - 1), 1.0 + (i % 2) * .06, z1 + .2, .15, ['#ff8fb5', '#ffffff', '#ffd34d', '#b9a6ff'][i % 4]);
  };
  boxWithFlowers(LWIN.x0, LWIN.x1); boxWithFlowers(WIN.x0, WIN.x1);
  // the step and the two pots by the door
  cb(O, CX, .06, z1 + .3, DOOR.x1 - DOOR.x0 + .2, .12, .6, STONE);
  for (const x of [-22.15, -17.85]) { cy(O, x, 0, z1 + .95, .3, .36, '#d9825a'); cy(O, x, .34, z1 + .95, .27, .04, '#5b4030'); for (let k = 0; k < 5; k++) ball(O, x + Math.cos(k * 1.3) * .15, .56 + (k % 2) * .08, z1 + .95 + Math.sin(k * 1.3) * .15, .1, ['#ff8dbb', '#ffd34d', '#57ad4a', '#ffffff'][k % 4]); circles.push([x, z1 + .95, .36]); }

  // the awning: pink and white stripes, hinged on the wall over the door and the window, sloping down to the yard
  const AW = { a: .43, d: 1.3, y: 2.95, x0: -21.9, x1: -14.1 }, SW = (AW.x1 - AW.x0) / 8;
  for (let k = 0; k < 8; k++) {
    const xc = AW.x0 + SW * (k + .5), zc = z1 + AW.d / 2 * Math.cos(AW.a), yc = AW.y - AW.d / 2 * Math.sin(AW.a);
    cb(O, xc, yc, zc, SW + .01, .05, AW.d, k % 2 ? WHITE : PINK, AW.a, 0, 0);
  }
  // the lantern by the door: hung under the awning, glowing at night
  const zL = z1 + .6;
  rod(O, [CX, 2.62, zL], [CX, 2.36, zL], .03, '#6b5a4a');
  cb(O, CX, 2.34, zL, .34, .04, .34, TIMBER);
  cb(GLOW, CX, 2.18, zL, .26, .28, .26, '#ffe3a3');
  cb(O, CX, 2.0, zL, .3, .04, .3, TIMBER);
  // the sign over the shop: the fascia, with a picture sign on its front (see the texture below)
  cb(O, CX, 3.46, EAVE_F - .02, x1 - x0 + .2, .62, .12, PINK);
  cb(O, CX, 3.46, EAVE_B + .02, x1 - x0 + .2, .62, .12, PINK_D);
  // the chimney: it starts above the ceiling, so nothing of it is seen from inside
  const CHIM = { x: -17.5, z: -85.3 };
  cb(O, CHIM.x, 6.45, CHIM.z, .9, 5.1, .9, BRICK);      // from 3.9 (above the ceiling) up to 9.0 cb(O, CHIM.x, 8.98, CHIM.z, 1.08, .16, 1.08, TIMBER);

  // the side walls: timber posts and beams, and a small window on the right
  for (const x of [x0 - .05, x1 + .05]) {
    cb(O, x, 2.62, CZ, .16, .1, z1 - z0, TIMBER);
    for (const z of [z0 + .1, -86.2, -82.4, -80.1, z1 - .1]) cb(O, x, 1.9, z, .08, 3.8, .18, TIMBER);
  }
  { const zc = -82.4, w = 1.6, y0 = 1.0, y1 = 2.5, fx = x1 + .03;
    cb(O, fx, y0, zc, .1, .1, w + .2, WHITE); cb(O, fx, y1, zc, .1, .1, w + .2, WHITE);
    cb(O, fx, (y0 + y1) / 2, zc - w / 2, .1, y1 - y0, .1, WHITE); cb(O, fx, (y0 + y1) / 2, zc + w / 2, .1, y1 - y0, .1, WHITE);
    poly(GL, [[x1 - .17, y0, zc - w / 2], [x1 - .17, y0, zc + w / 2], [x1 - .17, y1, zc + w / 2], [x1 - .17, y1, zc - w / 2]], '#d9f3ff', [1, 0, 0]);
    cb(O, fx, y0 - .07, zc, .3, .14, w + .4, PINK); }
  // a big muffin, 1.2 m high, on a plinth on the ridge: a cup, a cream dome, a cherry on top
  cb(O, CX - 1.5, 6.69, RIDGE_Z, .9, .78, .6, STONE);
  cy(O, CX - 1.5, 7.08, RIDGE_Z, .48, .42, '#d9a56a', 14); cy(O, CX - 1.5, 7.08, RIDGE_Z, .5, .05, '#b98a5a', 14);
  ball(O, CX - 1.5, 7.5, RIDGE_Z, .5, '#fff1d6', .75); ball(O, CX - 1.5, 7.88, RIDGE_Z, .3, '#8fa8ea', .7);
  ball(O, CX - 1.5, 8.18, RIDGE_Z, .12, '#ff3b5c');
  // the gables at both ends, with a timber post
  const gable = (x, n) => {
    poly(O, [[x, 3.8, z1 - .05], [x, 4, z1 - .05], [x, RIDGE_Y, RIDGE_Z], [x, 4, z0 + .05], [x, 3.8, z0 + .05]].map(p => p), CREAM, n);
    rod(O, [x, 3.8, RIDGE_Z], [x, RIDGE_Y - .05, RIDGE_Z], .16, TIMBER);
  };
  gable(x0 - .03, [-1, 0, 0]); gable(x1 + .03, [1, 0, 0]);

  // the roof: two tiled slopes, a ridge, and a round window in the front slope
  const tiles = document.createElement('canvas'); tiles.width = 256; tiles.height = 256;
  { const g = tiles.getContext('2d'); g.fillStyle = TILE; g.fillRect(0, 0, 256, 256);
    for (let r = 0; r < 8; r++) for (let c = 0; c < 4; c++) { const ox = (c + (r % 2) * .5) * 64, oy = r * 32;
      g.fillStyle = r % 2 ? TILE : '#c4664a'; g.beginPath(); g.arc(ox + 32, oy + 32, 32, 0, Math.PI); g.fill();
      g.strokeStyle = TILE_D; g.lineWidth = 3; g.beginPath(); g.arc(ox + 32, oy + 32, 31, 0, Math.PI); g.stroke(); } }
  const roofTex = ctx.canvasTex(tiles); roofTex.wrapS = roofTex.wrapT = 1000;
  const Q = new Quads(), XL = x0 - .3, XR = x1 + .3;
  const fy = (z) => ROOF_Y + (EAVE_F - z) * (RIDGE_Y - ROOF_Y) / (EAVE_F - RIDGE_Z);   // the front slope's height at z
  Q.quad([XL, ROOF_Y, EAVE_F], [XR, ROOF_Y, EAVE_F], [XR, RIDGE_Y, RIDGE_Z], [XL, RIDGE_Y, RIDGE_Z], [0, .86, .51], [0, 0, 5, 0, 5, 2.5, 0, 2.5]);
  Q.quad([XL, RIDGE_Y, RIDGE_Z], [XR, RIDGE_Y, RIDGE_Z], [XR, ROOF_Y, EAVE_B], [XL, ROOF_Y, EAVE_B], [0, .86, -.51], [0, 0, 5, 0, 5, 2.5, 0, 2.5]);
  const roofMesh = new T.Mesh(Q.build(), new T.MeshLambertMaterial({ map: roofTex, side: T.DoubleSide }));
  root.add(roofMesh);
  cb(O, CX, RIDGE_Y + .04, RIDGE_Z, XR - XL, .1, .34, TILE_D);
  { // a dormer on the front slope: a little house with its own roof, and a lit window in its front
    const dx = -22.6, zc = -80.2, w = .9, hh = .55, d = .7, yb = fy(zc) - .25;   // its bottom is buried in the roof
    cb(O, dx, yb + hh / 2, zc, w, hh, d, CREAM);
    const half = w / 2 + .08, L = Math.hypot(half, .45), th = Math.atan2(.45, half);
    cb(O, dx - half / 2, yb + hh + .225, zc, L, .05, d + .1, TILE, 0, 0, th);    // the left slope
    cb(O, dx + half / 2, yb + hh + .225, zc, L, .05, d + .1, TILE, 0, 0, -th);   // the right slope
    poly(O, [[dx - w / 2, yb + hh, zc + d / 2 + .005], [dx + w / 2, yb + hh, zc + d / 2 + .005], [dx, yb + hh + .45, zc + d / 2 + .005]], CREAM, [0, 0, 1]);
    poly(WINL, [[dx - .24, yb + .12, zc + d / 2 + .01], [dx + .24, yb + .12, zc + d / 2 + .01], [dx + .24, yb + .5, zc + d / 2 + .01], [dx - .24, yb + .5, zc + d / 2 + .01]], '#7fb0c8');
    cb(O, dx, yb + .5, zc + d / 2 + .03, .6, .05, .05, WHITE); cb(O, dx, yb + .31, zc + d / 2 + .03, .05, .38, .05, WHITE);
  }
  // the sign on the fascia: 'Bakery' and a muffin, from a picture
  const signC = document.createElement('canvas'); signC.width = 2048; signC.height = 128;
  { const g = signC.getContext('2d'); g.fillStyle = PINK; g.fillRect(0, 0, 2048, 128);
    g.fillStyle = '#fff3dd'; g.beginPath(); g.roundRect(20, 14, 2008, 100, 50); g.fill();
    g.fillStyle = '#6b3a24'; g.font = '700 118px Fredoka, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Bakery', 1024, 66);
    g.fillStyle = '#d9a56a'; g.beginPath(); g.moveTo(1520, 124); g.lineTo(1556, 52); g.lineTo(1692, 52); g.lineTo(1728, 124); g.closePath(); g.fill();
    g.fillStyle = '#fff1d6'; g.beginPath(); g.ellipse(1624, 60, 62, 46, 0, Math.PI, 0); g.fill(); g.fillStyle = '#3f4fb5'; g.beginPath(); g.arc(1600, 50, 9, 0, 7); g.arc(1640, 56, 9, 0, 7); g.arc(1620, 34, 7, 0, 7); g.fill(); }
  const signTex = ctx.canvasTex(signC);
  const SG = new Quads(); SG.quad([XL + .7, 3.14, EAVE_F + .05], [XR - .7, 3.14, EAVE_F + .05], [XR - .7, 3.72, EAVE_F + .05], [XL + .7, 3.72, EAVE_F + .05], [0, 0, 1]);
  root.add(new T.Mesh(SG.build(), new T.MeshLambertMaterial({ map: signTex })));

  // ---- the yard: grass, the stone path and the courtyard, flower beds in the corners
  const LX = (LAND.x0 + LAND.x1) / 2, LZ = (LAND.z0 + LAND.z1) / 2;
  cb(O, LX, .01, LZ, LAND.x1 - LAND.x0, .02, LAND.z1 - LAND.z0, GRASS);
  for (let i = 0; i < 16; i++) cb(O, LAND.x0 + 2 + ((i * 37) % 26), .024, LAND.z0 + 2 + ((i * 53) % 18), 2.2 + (i % 3), .004, 1.8 + (i % 2), GRASS_D);
  for (let k = 0; k < 7; k++) cb(O, -20 + (k % 2 ? .45 : -.45), .035, -70.9 - k * .95, .9, .05, .72, k % 2 ? STONE : STONE_D);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) cb(O, -21.6 + i * 1.2, .035, -76.9 + j * .7, 1.1, .05, .64, i + j & 1 ? STONE : STONE_D);
  // the flower beds: a few clusters of flowers along the fences
  for (let i = 0; i < 26; i++) ball(O, LAND.x1 - .7 - (i % 3) * .3, .12, LAND.z0 + 1.5 + i * .6, .1, ['#ff8dbb', '#ffffff', '#ffd34d', '#b9a6ff', '#ff9d6b'][i % 5], .9);

  // ---- the wheat field: its soil and a low wooden edge, and a scarecrow with a baker's hat
  const F0 = { x0: -37, x1: -29.4, z0: -88, z1: -75.6 };
  cb(O, (F0.x0 + F0.x1) / 2, .015, (F0.z0 + F0.z1) / 2, F0.x1 - F0.x0, .03, F0.z1 - F0.z0, '#c79a5e');
  cb(O, (F0.x0 + F0.x1) / 2, .07, F0.z0 - .05, F0.x1 - F0.x0 + .12, .14, .12, WOOD);  cb(O, (F0.x0 + F0.x1) / 2, .07, F0.z1 + .05, F0.x1 - F0.x0 + .12, .14, .12, WOOD);
  cb(O, F0.x0 - .05, .07, (F0.z0 + F0.z1) / 2, .12, .14, F0.z1 - F0.z0, WOOD); cb(O, F0.x1 + .05, .07, (F0.z0 + F0.z1) / 2, .12, .14, F0.z1 - F0.z0, WOOD);
  const SX = -33.2, SZ = -89.4;
  cy(O, SX, 0, SZ, .05, 1.9, WOOD_D); cb(O, SX, 1.45, SZ, 1.3, .08, .08, WOOD_D); cb(O, SX, .7, SZ, .55, .9, .35, '#8fd3e8');
  ball(O, SX, 1.85, SZ, .2, '#f3d9a6'); cy(O, SX, 2.0, SZ, .36, .05, WHITE, 14); O.add(CONE, M4(SX, 2.25, SZ, .27, .4, .27), WHITE); cb(O, SX, 2.05, SZ, .3, .04, .3, PINK_D);
  circles.push([SX, SZ, .35]);
  // a bicycle with a basket of bread, by the house
  { const bx = -12.5, bz = -81; for (const dz of [-.5, .5]) O.add(RING, M4(bx, .36, bz + dz, .34, .34, .34, 0, Math.PI / 2, 0), '#5a4a44');
    rod(O, [bx, .36, bz - .5], [bx, .72, bz], .05, PINK_D); rod(O, [bx, .72, bz], [bx, .36, bz + .5], .05, PINK_D); rod(O, [bx, .72, bz], [bx, .96, bz + .1], .04, PINK_D);
    cb(O, bx, .95, bz - .55, .46, .24, .42, WOOD);
    for (let i = 0; i < 3; i++) ball(O, bx + (i - 1) * .13, 1.12, bz - .55, .1, ['#e8b56a', '#d9a05a', '#f0c27e'][i], .6);
    circles.push([bx, bz, .5]); }
  // a bench, a round table with two chairs and a parasol, a signpost
  cb(O, -12.3, .42, -74.3, 1.6, .08, .5, WOOD); cb(O, -12.3, .8, -74.6, 1.6, .5, .06, WOOD_D);
  for (const x of [-12.9, -11.7]) cb(O, x, .2, -74.3, .1, .4, .44, WOOD_D);
  const PX = -25, PZ = -73;
  cy(O, PX, .7, PZ, .55, .06, WHITE, 14); cy(O, PX, 0, PZ, .07, .7, WHITE); cy(O, PX, 0, PZ, .3, .05, WHITE);
  for (const zc of [-71.9, -74.1]) { cb(O, PX, .42, zc, .5, .06, .5, WOOD); cb(O, PX, .75, zc + (zc > PZ ? .27 : -.27), .5, .6, .05, WOOD_D); for (const [dx, dz] of [[-.2, -.2], [.2, -.2], [-.2, .2], [.2, .2]]) cb(O, PX + dx, .2, zc + dz, .05, .4, .05, WOOD_D); circles.push([PX, zc, .3]); }
  cy(O, PX, 0, PZ, .03, 2.3, WOOD_D); O.add(CONE, M4(PX, 2.35, PZ, 1.3, .5, 1.3), PINK_D); ball(O, PX, 2.62, PZ, .08, WHITE);
  circles.push([PX, PZ, .55]);
  cy(O, -14.5, 0, -72.5, .05, 1.4, WOOD_D); cb(O, -14.5, 1.3, -72.45, 1.3, .4, .06, PINK);
  // the blackboard easel on the path: 'Today: muffins and cakes'
  { const ex = -17.9, ez = -71.4;
    rod(O, [ex - .5, 0, ez + .35], [ex - .5, 1.3, ez], .05, WOOD_D); rod(O, [ex + .5, 0, ez + .35], [ex + .5, 1.3, ez], .05, WOOD_D);
    rod(O, [ex - .5, .55, ez + .05], [ex + .5, .55, ez + .05], .04, WOOD_D);
  }
  // the big standing sign by the north fence: 'Bakery' in letters a metre high, readable from the garden
  cy(O, -33.9, 0, -71.25, .08, 2.9, WOOD_D); cy(O, -28.5, 0, -71.25, .08, 2.9, WOOD_D);
  cb(O, -31.2, 2.35, -71.27, 5.6, 1.4, .06, WOOD_D);
  circles.push([-33.9, -71.25, .15], [-28.5, -71.25, .15]);
  // the herb bed by the fence: soil, and bushes of green and purple herbs
  cb(O, -12.0, .1, -76.4, 1.8, .2, .9, '#7a5a3b'); colliders.push({ x0: -12.9, x1: -11.1, z0: -76.85, z1: -75.95, y0: 0, y1: .6 });
  for (let i = 0; i < 12; i++) ball(O, -12.7 + (i % 4) * .45, .3 + (i % 2) * .04, -76.7 + Math.floor(i / 4) * .35, .17, i % 3 ? '#5fae4c' : '#9b7fd6', .8);
  // loaves in a basket by the door
  cy(O, -16.4, 0, -77.0, .32, .22, '#d9a56a', 14); circles.push([-16.4, -77.0, .36]);
  for (let i = 0; i < 4; i++) ball(O, -16.4 + (i % 2 - .5) * .22, .3 + Math.floor(i / 2) * .05, -77.0 + (i % 2 ? .08 : -.08), .12, ['#e8b56a', '#d9a05a'][i % 2], .5);
  // flower pots by the gate
  for (const [x, z] of [[-17.6, -75.6], [-23.2, -75.6]]) { cy(O, x, 0, z, .3, .36, '#d9825a'); cy(O, x, .34, z, .27, .04, '#5b4030'); for (let k = 0; k < 5; k++) ball(O, x + Math.cos(k * 1.3) * .15, .56 + (k % 2) * .08, z + Math.sin(k * 1.3) * .15, .1, ['#ff8dbb', '#ffd34d', '#57ad4a', '#ffffff'][k % 4]); circles.push([x, z, .35]); }

  // ---- the fences round the land, with colliders: a player never gets out. The gate is at D.BAKERY.gate, in the garden's fence
  picketLine(O, LAND.x0, LAND.z0, LAND.x1, LAND.z0);                 // south
  picketLine(O, LAND.x0, LAND.z0, LAND.x0, -70.4);                   // west
  picketLine(O, LAND.x1, LAND.z0, LAND.x1, LAND.z1);                 // east
  picketLine(O, LAND.x0, -70.4, -31, -70.4);                         // north-west; the garden's fence takes over at x -31
  colliders.push(
    { x0: LAND.x0 - .2, x1: LAND.x1 + .2, z0: LAND.z0 - .2, z1: LAND.z0 + .2, y0: 0, y1: 2 },   // south
    { x0: LAND.x0 - .2, x1: LAND.x0 + .2, z0: LAND.z0 - .2, z1: -70.2, y0: 0, y1: 2 },           // west
    { x0: LAND.x1 - .2, x1: LAND.x1 + .2, z0: LAND.z0 - .2, z1: LAND.z1, y0: 0, y1: 2 },         // east
    { x0: LAND.x0 - .2, x1: -31, z0: -70.6, z1: -70.2, y0: 0, y1: 2 }                           // north-west
  );

  // ---- the house walls, the door gap left open
  colliders.push(
    { x0: x0, x1: x1, z0: z0, z1: z0 + .35, y0: 0, y1: 2 },
    { x0: x0, x1: x0 + .35, z0: z0, z1: z1, y0: 0, y1: 2 },
    { x0: x1 - .35, x1: x1, z0: z0, z1: z1, y0: 0, y1: 2 },
    { x0: x0, x1: DOOR.x0, z0: z1 - .35, z1: z1, y0: 0, y1: 2 },
    { x0: DOOR.x1, x1: x1, z0: z1 - .35, z1: z1, y0: 0, y1: 2 }
  );

  // ================= THE INSIDE: a warm, full room. The inside group is only drawn when the player is within 20 m.
  const IG = new T.Group(); IG.name = 'bakery-inside'; root.add(IG);
  const tmpM = new T.Matrix4(), ID_Q = new T.Quaternion();
  const I = new Mesher();
  const insideMat = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide, emissive: new T.Color(0, 0, 0) });
  const EMIT_NIGHT = new T.Color(.1, .06, .03);       // a little warm light at night, not yellow all over
  const W = IN.x1 - IN.x0, Dp = IN.z1 - IN.z0;
  // the dark base: one closed board under the floor, and closed walls, so no light can shine through a seam
  cb(I, CX, .01, CZ, W + .04, .02, Dp + .04, WOOD_D);
  cb(I, IN.x0 + .01, 1.9, CZ, .02, 3.72, Dp, CREAM);                  // left wall
  cb(I, IN.x1 - .01, 1.9, CZ, .02, 3.72, Dp, CREAM);                  // right wall
  cb(I, CX, 1.9, IN.z0 + .01, W, 3.72, .02, CREAM);                   // back wall
  // the front wall, with the door and the two windows left open, and curtains at the windows
  const front = (xa, xb, ya, yb, c, d = .02) => cb(I, (xa + xb) / 2, (ya + yb) / 2, IN.z1 - d / 2, xb - xa, yb - ya, d, c);
  front(IN.x0, LWIN.x0, 0, 3.74, CREAM); front(LWIN.x0, LWIN.x1, 0, LWIN.y0, CREAM); front(LWIN.x0, LWIN.x1, LWIN.y1, 3.74, CREAM); front(LWIN.x1, DOOR.x0, 0, 3.74, CREAM);
  front(DOOR.x1, WIN.x0, 0, 3.74, CREAM); front(WIN.x0, WIN.x1, 0, WIN.y0, CREAM); front(WIN.x0, WIN.x1, WIN.y1, 3.74, CREAM); front(WIN.x1, IN.x1, 0, 3.74, CREAM); front(DOOR.x0, DOOR.x1, DOOR.h, 3.74, CREAM);
  for (const w of [LWIN, WIN]) {
    const L = w.x1 - w.x0; cb(I, (w.x0 + w.x1) / 2, w.y1 + .12, IN.z1 - .12, L + .3, .05, .05, WOOD_D);
    for (let k = 0; k < 5; k++) for (const s of [-1, 1]) cb(I, (s < 0 ? w.x0 : w.x1) - s * (.02 + k * .1), (w.y0 + w.y1) / 2 + .03, IN.z1 - .1 - (k % 2) * .03, .1, w.y1 - w.y0 + .12, .04, k % 2 ? '#fff6f9' : PINK);
    for (let k = 0; k < Math.round(L / .22); k++) cb(I, w.x0 + .11 + k * .22, w.y1 - .06, IN.z1 - .1 - (k % 2) * .03, .2, .26, .03, k % 2 ? '#fff6f9' : PINK);
  }
  // the floor: wooden boards that overlap, and checked tiles by the oven
  for (let x = IN.x0, k = 0; x < IN.x1; x += .57, k++) cb(I, x + .28, .035, CZ, .6, .03, Dp, k % 2 ? WOOD : '#e6b67f');
  for (let i = 0; i < 8; i++) for (let j = 0; j < 6; j++) cb(I, IN.x0 + .25 + i * .5, .06, IN.z0 + .25 + j * .5, .47, .03, .47, (i + j) % 2 ? PINK : '#fff8ee');
  // the walls: mint boards at the bottom and a pink stripe above, in front of the cream walls
  const wallIn = (xc, zc, w, d) => { cb(I, xc, .5, zc, w, 1, d, MINT); cb(I, xc, 2.3, zc, w, .15, d, PINK); };
  wallIn(CX, IN.z0 + .045, W, .05); wallIn(IN.x0 + .045, CZ, .05, Dp); wallIn(IN.x1 - .045, CZ, .05, Dp);
  for (const [a, b] of [[IN.x0, LWIN.x0 - .2], [LWIN.x1 + .2, DOOR.x0], [DOOR.x1, WIN.x0 - .2]]) front(a, b, 2.225, 2.375, PINK, .07);
  front(IN.x0, DOOR.x0, 0, .88, MINT, .07); front(DOOR.x1, IN.x1, 0, .88, MINT, .07);
  cb(I, CX, 3.72, CZ, W, .05, Dp, CREAM2);                             // the ceiling
  for (const z of [-87, -84, -81, -78.6]) cb(I, CX, 3.575, z, W, .26, .24, WOOD_D);
  for (const x of [-24, -20, -16]) cb(I, x, 3.575, CZ, .24, .26, Dp, WOOD_D);
  // bunting under the ceiling: two strings with little pennants
  for (const [z, cols] of [[-86.9, ['#f7a8c4', '#fff1d6', '#8fd8b5', '#ffd166']], [-79.3, ['#9fc6ff', '#ffd166', '#f7a8c4', '#8fd8b5']]]) {
    for (let k = 0; k < 12; k++) {
      const x = -25.2 + k * 0.95, x2 = x + .95, y = 3.3 - .18 * Math.sin(Math.PI * (k + .5) / 12), y2 = 3.3 - .18 * Math.sin(Math.PI * (k + 1.5) / 12);
      rod(I, [x, y, z], [x2, y2, z], .015, '#6b5a4a');
      poly(I, [[x + .1, y - .01, z], [x + .75, y - .01, z], [x + .42, y - .42, z]], cols[k % 4], [0, 0, 1]);
    }
  }
  // the two pendant lamps over the work table: big shades of warm glass, at the real lights (y 3.3)
  for (const [x, z] of [[-22.5, -83], [-17.5, -83]]) { rod(I, [x, 3.7, z], [x, 3.5, z], .03, '#6b5a4a'); ball(GLOW, x, 3.33, z, .13, '#ffe9b0'); I.add(CYL_OPEN, M4(x, 3.43, z, .3, .26, .3), PINK); }
  // the brick oven: a rounded dome of single bricks in several reds, a wide arch, a big glass door, a shelf with a kettle
  const OV = { x: -24.1, z: -86.3 };
  cb(I, -25.25, 1.1, OV.z, .7, 2.2, 2.6, BRICK);            // left side
  cb(I, -22.95, 1.1, OV.z, .7, 2.2, 2.6, BRICK);            // right side
  cb(I, OV.x, 1.1, -87.25, 1.6, 2.2, .7, BRICK);            // back
  cb(I, OV.x, .12, OV.z, 1.6, .24, 2.6, BRICK);             // bottom
  cb(I, OV.x, 2.0, OV.z, 1.6, .5, 2.6, BRICK);              // top, under the dome
  const BRICKS = ['#b5573f', '#c4664a', '#a24b35', '#cf7457', '#b85c43'];
  I.add(new T.SphereGeometry(1, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2), M4(OV.x, 2.2, OV.z, 1.46, .8, 1.27), '#8f4230'); // the dome: a closed shell, dark like mortar, and bricks laid on it in rows
  for (let r = 0; r < 6; r++) {
    const el = .1 + r * .25, n = Math.max(1, Math.round(15 * Math.cos(el)));
    for (let c = 0; c < n; c++) {
      const az = (c + (r % 2) * .5) / n * Math.PI * 2, up = new T.Vector3(Math.cos(el) * Math.cos(az) / 1.46, Math.sin(el) / .8, Math.cos(el) * Math.sin(az) / 1.27).normalize(), side = new T.Vector3(-Math.sin(az), 0, Math.cos(az)), fwd = new T.Vector3().crossVectors(side, up);
      const m = new T.Matrix4().makeBasis(side.multiplyScalar(Math.PI * 2 * 1.36 * Math.cos(el) / n * .9), up.multiplyScalar(.07), fwd.multiplyScalar(.27)).setPosition(OV.x + Math.cos(el) * Math.cos(az) * 1.46, 2.2 + Math.sin(el) * .8, OV.z + Math.cos(el) * Math.sin(az) * 1.27);
      I.add(BOX, m, BRICKS[(r * 3 + c * 2) % BRICKS.length]);
    }
  }
  I.add(new T.TorusGeometry(.98, .1, 6, 16, Math.PI), M4(OV.x, 2.2, -85.02, 1, .55, 1, 0, 0, 0), '#a24b35'); // the brick arch over the door, standing on the two sides
  cb(I, OV.x, .99, -85.02, 1.9, .06, .1, IRON); cb(I, OV.x, .23, -85.02, 1.9, .06, .1, IRON);
  cb(I, -24.9, .99, -85.02, .06, 1.5, .1, IRON); cb(I, -23.3, .99, -85.02, .06, 1.5, .1, IRON);
  I.add(new T.TorusGeometry(.8, .06, 6, 14, Math.PI), M4(OV.x, 1.75, -85.02), IRON);
  cy(I, -23.1, 2.5, OV.z, .12, 1.3, COPPER);
  cb(I, -22.25, 1.75, -85.2, .9, .06, .42, WOOD_D); cb(I, -22.25, 1.5, -85.2, .06, .5, .06, WOOD_D);   // the shelf on the oven's side
  ball(I, -22.25, 1.9, -85.2, .14, '#d9825a', .9); cy(I, -22.25, 1.75, -85.2, .14, .0 + .15, '#c0793f', 10);
  rod(I, [-22.1, 2.0, -85.2], [-21.85, 2.28, -85.2], .03, COPPER_D); ball(I, -21.8, 2.3, -85.2, .05, COPPER_D);  // the copper kettle
  // wood under the oven and beside it, and a bread shovel leaning on the front
  for (const [y, z] of [[.1, -84.5], [.27, -84.5], [.1, -84.75]]) cb(I, -24.1 + (y > .2 ? .05 : 0), y, z, 2.0, .2, .2, '#b98a5a');
  for (const [x, y] of [[-21.7, .11], [-21.7, .29], [-21.5, .11]]) cb(I, x, y, -84.6, .2, .2, .9, '#b98a5a');
  rod(I, [-22.2, .05, -84.3], [-23.0, 1.5, -84.95], .035, WOOD_L); cb(I, -23.05, 1.55, -84.98, .28, .46, .04, '#e8d3a6', 0, 0, .3);
  // the oven glass and the glow inside
  GLOW.add(BOX, M4(OV.x, 1.0, -86.87, 1.6, 1.5, .03), '#ff9a4d');
  poly(GL, [[-24.9, .24, -84.99], [-23.3, .24, -84.99], [-23.3, 1.75, -84.99], [-24.9, 1.75, -84.99]], '#ffffff');
  colliders.push({ x0: OV.x - 1.5, x1: OV.x + 1.5, z0: -87.6, z1: -85.0, y0: 0, y1: 2.6 });
  // the shelves on the left wall, full of bread, jars, cake boxes and a basket of baguettes
  const SH = { x0: IN.x0, x1: IN.x0 + .62, z0: -84.2, z1: -78.8 }, SHX = (SH.x0 + SH.x1) / 2;
  for (const y of [.95, 1.65, 2.35]) cb(I, SHX, y, (SH.z0 + SH.z1) / 2, SH.x1 - SH.x0, .05, SH.z1 - SH.z0, WOOD_D);
  for (let s = 0; s < 3; s++) for (let k = 0; k < 5; k++) {
    const y = [.95, 1.65, 2.35][s] + .025, z = -83.7 + k * .95, kind = (s * 2 + k) % 5;
    if (kind === 0) { ball(I, SHX, y + .1, z, .17, '#e8b56a', .55); cb(I, SHX, y + .05, z, .01, .01, .01, '#000000'); }  // round bread
    else if (kind === 1) { cy(I, SHX, y, z, .1, .26, ['#ff8dbb', '#b9a6ff', '#ffd34d', '#8fd8b5'][k % 4], 10); cy(I, SHX, y + .26, z, .105, .04, WOOD_L, 10); }   // jar of sweets
    else if (kind === 2) { cb(I, SHX, y + .12, z, .42, .24, .4, PINK); cb(I, SHX, y + .12, z, .44, .05, .06, WHITE); }   // cake box with a ribbon
    else if (kind === 3) { ball(I, SHX, y + .08, z, .2, '#d9a05a', .4); cb(I, SHX, y + .05, z, .01, .01, .01, '#000000'); }   // a loaf
    else { for (let c = 0; c < 3; c++) cy(I, SHX, y, z - .2 + c * .2, .06, .1, WHITE, 6); }   // a row of cups
  }
  cy(I, SHX, .0, -79.5, .24, .05, WOOD_L, 14);                      // a basket of baguettes on the bottom edge
  for (let b = 0; b < 4; b++) cy(I, SHX, .05, -79.7 + b * .1, .045, .5, '#e0a85c', 6);
  colliders.push({ x0: SH.x0, x1: SH.x1, z0: SH.z0, z1: SH.z1, y0: 0, y1: 2.6 });
  // the blackboard on the back wall, with a wooden frame and a ladle rack beside it
  cb(I, -19.9, 1.65, IN.z0 + .03, 4.1, 1.25, .04, WOOD_D);
  for (const x of [-21.95, -17.85]) cb(I, x, 1.65, IN.z0 + .05, .1, 1.25, .04, WOOD_D);
  cb(I, -19.9, 1.04, IN.z0 + .05, 4.1, .1, .04, WOOD_D); cb(I, -19.9, 2.27, IN.z0 + .05, 4.1, .1, .04, WOOD_D);
  rod(I, [-17.6, 2.15, IN.z0 + .12], [-16.4, 2.15, IN.z0 + .12], .04, WOOD_D);
  for (const [x, c] of [[-17.3, COPPER], [-16.9, COPPER_D], [-16.5, COPPER]]) { rod(I, [x, 2.15, IN.z0 + .12], [x, 1.9, IN.z0 + .12], .02, '#6b5a4a'); ball(I, x, 1.8, IN.z0 + .12, .11, c, .7); }
  // the tall glass cabinet in the back-right corner, with cakes and muffins on three shelves (no sticks: they stand in the cabinet)
  const CB = { x0: -15.9, x1: -14.4, z0: -87.5, z1: -85.6, h: 2.3 };
  cb(I, (CB.x0 + CB.x1) / 2, .15, (CB.z0 + CB.z1) / 2, CB.x1 - CB.x0, .3, CB.z1 - CB.z0, CREAM);
  cb(I, (CB.x0 + CB.x1) / 2, CB.h + .03, (CB.z0 + CB.z1) / 2, CB.x1 - CB.x0 + .06, .06, CB.z1 - CB.z0 + .06, WOOD);
  for (const y of [.9, 1.5]) cb(I, (CB.x0 + CB.x1) / 2, y, (CB.z0 + CB.z1) / 2, CB.x1 - CB.x0, .05, CB.z1 - CB.z0, WOOD);
  for (const z of [CB.z0 + .03, CB.z1 - .03]) cb(I, (CB.x0 + CB.x1) / 2, 1.3, z, CB.x1 - CB.x0, 2.0, .06, WOOD_D);   // the sides
  cb(I, CB.x1 - .03, 1.3, (CB.z0 + CB.z1) / 2, .06, 2.0, CB.z1 - CB.z0, WOOD_D);                                   // the back
  poly(GL, [[CB.x0 + .02, .3, CB.z0 + .05], [CB.x0 + .02, .3, CB.z1 - .05], [CB.x0 + .02, CB.h, CB.z1 - .05], [CB.x0 + .02, CB.h, CB.z0 + .05]], '#d9f3ff', [-1, 0, 0]);   // the glass front
  const CAKE_IDS = ['muffin.strawberry', 'cake.strawberry', 'muffin.blueberry', 'cake.lemon', 'muffin.choco', 'cake.rainbow', 'muffin.vanilla', 'cake.choco', 'muffin.blueberry'];
  CAKE_IDS.forEach((id, n) => {                                     // three shelves of three: each one on its shelf top
    const row = Math.floor(n / 3), col = n % 3, y = [.3, .9, 1.5][row] + .05, z = -87.05 + col * .55;
    sweetAt(I, id, CB.x0 + .45, y, z, .62);
  });
  // the long counter with its glass front: cakes under glass, a tray, a cash register and a jar of cookies
  cb(I, -16.0, .46, -78.85, 2.8, .92, .9, CREAM);
  cb(I, -16.0, .94, -78.85, 2.8, .06, .9, WHITE);
  cb(I, -16.0, .6, -79.32, 2.8, .1, .04, PINK);
  cb(I, -15.35, .985, -78.9, 1.1, .03, .8, WOOD);
  for (const [x, z, w, d] of [[-15.35, -79.3, 1.1, .05], [-15.35, -78.5, 1.1, .05], [-15.9, -78.9, .05, .8], [-14.8, -78.9, .05, .8]]) cb(I, x, 1.04, z, w, .08, d, WOOD_L);
  cb(I, -14.85, 1.10, -79.05, .5, .26, .3, '#8fa7b5');                     // the cash register, on the counter top
  cb(I, -14.85, 1.275, -79.05, .42, .06, .22, '#2f3b45', -.3);
  for (let k = 0; k < 6; k++) cb(I, -14.98 + (k % 3) * .12, 1.25, -79.18 + Math.floor(k / 3) * .1, .06, .03, .06, ['#ff8dbb', '#ffd34d', '#8fd8b5'][k % 3]);
  poly(GL, [[-17.4, .99, -79.28], [-16.3, .99, -79.28], [-16.3, 1.45, -79.28], [-17.4, 1.45, -79.28]], '#d9f3ff');
  poly(GL, [[-17.4, 1.45, -79.28], [-16.3, 1.45, -79.28], [-16.3, 1.45, -78.45], [-17.4, 1.45, -78.45]], '#d9f3ff', [0, 1, 0]);
  poly(GL, [[-17.4, .99, -79.28], [-17.4, 1.45, -79.28], [-17.4, 1.45, -78.45], [-17.4, .99, -78.45]], '#d9f3ff', [-1, 0, 0]);
  poly(GL, [[-16.3, .99, -79.28], [-16.3, 1.45, -79.28], [-16.3, 1.45, -78.45], [-16.3, .99, -78.45]], '#d9f3ff', [1, 0, 0]);
  for (const [i, id] of ['muffin.vanilla', 'cake.choco', 'muffin.blueberry', 'cake.lemon'].entries()) sweetAt(I, id, -17.05 + (i % 2) * .5, .97, -79.05 + Math.floor(i / 2) * .45 - .1, .42);
  colliders.push({ x0: -17.4, x1: -14.6, z0: -79.35, z1: -78.4, y0: 0, y1: 2 });
  // a basket of baguettes on the floor by the counter end
  cy(I, -14.6, .0, -80.3, .2, .1, WOOD_L, 10);
  // the copper pans hang on the right wall, by the counter
  rod(I, [-14.45, 2.95, -84.6], [-14.45, 2.95, -82.9], .05, WOOD_D);
  for (const [z, s] of [[-84.3, 1], [-83.5, .85]]) { I.add(CYL[14], M4(-14.45, 2.62, z, .22 * s, .05, .22 * s, 0, 0, Math.PI / 2), s > .95 ? COPPER : COPPER_D); rod(I, [-14.45, 2.95, z], [-14.45, 2.8, z], .03, WOOD_D); }
  // the clock and a framed picture on the right wall
  { const x = IN.x1, z = -81.4, y = 2.86; I.add(CYL[14], M4(x - .05, y, z, .36, .08, .36, 0, 0, Math.PI / 2), PINK_D); I.add(CYL[14], M4(x - .08, y, z, .3, .05, .3, 0, 0, Math.PI / 2), '#fff7e8');
    for (let k = 0; k < 12; k++) cb(I, x - .11, y + Math.cos(k * .5236) * .25, z + Math.sin(k * .5236) * .25, .01, .03, .03, WOOD_D);
    rod(I, [x - .12, y, z], [x - .12, y + .2, z], .025, '#4a2140'); rod(I, [x - .12, y, z], [x - .12, y + .04, z - .13], .025, '#4a2140');
    for (const [pz, c, d] of [[-80.5, '#cfeafc', '#ff8fb5'], [-82.3, '#fff1c9', '#a98bf0']]) { cb(I, x - .04, 1.68, pz, .05, .84, .68, WOOD_L); cb(I, x - .07, 1.68, pz, .03, .7, .54, c); // pictures of a cupcake
      cb(I, x - .09, 1.5, pz, .02, .16, .2, d); for (const [dy, w] of [[.12, .3], [.21, .22], [.29, .12]]) cb(I, x - .09, 1.5 + dy, pz, .02, .09, w, '#ffffff'); ball(I, x - .09, 1.87, pz, .04, '#e8323f'); } }
  // the big mixer, pink enamel, closer to the table
  const MX = { x: -17.2, z: -84.3 };
  cy(I, MX.x, 0, MX.z, .6, .18, PINK, 14); cy(I, MX.x, .18, MX.z, .48, .97, PINK, 14);
  I.add(CYL_OPEN, M4(MX.x, 1.32, MX.z, .46, .34, .46), STEEL);                       // the steel bowl, open at the top
  cb(I, MX.x, 1.75, MX.z, .9, .35, .7, PINK); cb(I, MX.x, 1.55, MX.z, .3, .2, .3, PINK_D);
  circles.push([MX.x, MX.z, .6]);
  // the table: a big wooden top on four legs (legs run from the floor up to the top), with things on it
  const TB = { x0: -21.3, x1: -18.7, z0: -83.55, z1: -82.45 }, TT = .95;
  cb(I, -20, TT, -83, TB.x1 - TB.x0, .08, TB.z1 - TB.z0, WOOD);
  for (const [x, z] of [[-21.1, -83.4], [-18.9, -83.4], [-21.1, -82.6], [-18.9, -82.6]]) cb(I, x, TT / 2, z, .12, TT - .04, .12, WOOD_D);
  const TOP = .99;
  cy(I, -20.6, TOP, -83.1, .26, .16, COPPER, 14); cy(I, -20.6, TOP, -83.1, .24, .02, COPPER_D, 14);   // copper bowl with dough
  ball(I, -20.6, TOP + .14, -83.1, .14, '#f7e7c2', .7);
  cy(I, -19.85, TOP, -82.75, .15, .08, WHITE, 14); for (const [x, z] of [[-19.9, -82.78], [-19.8, -82.7], [-19.88, -82.68]]) ball(I, x, TOP + .1, z, .045, '#fff4d6', .75);   // egg bowl with eggs
  cy(I, -19.25, TOP, -83.25, .08, .16, WHITE, 10); rod(I, [-19.25, TOP + .08, -83.25], [-19.08, TOP + .16, -83.25], .03, WHITE);   // milk jug
  rod(I, [-19.6, TOP + .055, -82.6], [-19.0, TOP + .055, -82.6], .11, WOOD_L);                  // rolling pin on the dough
  cy(I, -19.3, TOP, -82.6, .2, .03, '#f3d9a6', 10);                                               // dough on the board
  for (const [x, z] of [[-21.0, -82.7], [-20.85, -82.62]]) I.add(new T.TorusGeometry(.06, .012, 5, 10), M4(x, TOP + .02, z, 1, 1, 1, Math.PI / 2, 0, 0), '#ff8dbb');   // cookie cutters
  cb(I, -21.0, TOP + .1, -83.3, .24, .02, .18, '#e8d3a6', -.35);                               // cookbook on its stand
  cb(I, -21.0, TOP + .04, -83.3, .06, .1, .15, WOOD_D);
  // an open flour bag on the floor by the table corner
  ball(I, -21.55, .2, -81.95, .24, '#fff8ee', .95); cy(I, -21.55, .36, -81.95, .15, .1, '#f3e6cf', 10); ball(I, -21.55, .46, -81.95, .13, '#ffffff', .4);
  colliders.push({ x0: TB.x0, x1: TB.x1, z0: TB.z0, z1: TB.z1, y0: 0, y1: 2 });
  // the small table by the rug with two stools and a cake under a glass dome
  const ST = { x: -18.0, z: -80.7 };
  cy(I, ST.x, 0, ST.z, .07, .7, WOOD_D); cy(I, ST.x, .7, ST.z, .42, .06, PINK_D, 14);
  cy(I, ST.x, .76, ST.z, .2, .03, WHITE, 14);
  sweetAt(I, 'cake.rainbow', ST.x, .79, ST.z, .55);
  ball(GL, ST.x, .79, ST.z, .3, '#ffffff', .7);                                  // a glass dome over the cake
  for (const sz of [-1, 1]) { cy(I, ST.x, 0, ST.z + sz * .55, .14, .42, PINK, 10); cy(I, ST.x, .42, ST.z + sz * .55, .16, .05, WHITE, 10); }
  circles.push([ST.x, ST.z, .45], [ST.x, ST.z - .55, .2], [ST.x, ST.z + .55, .2]);
  // the round rug with a cream ring, under the table
  cy(I, -19.9, .045, -80.4, 1.3, .02, '#ffc2d6', 14); cy(I, -19.9, .07, -80.4, .9, .02, '#fff8ee', 14);
  // the sacks of flour by the front-left corner: a separate instanced mesh (see SACKS), and a tied top
  for (const [x, z] of [[-24.4, -79.4], [-23.5, -79.1], [-24.1, -80.3]]) { cy(I, x, .52, z, .06, .08, WOOD_L, 6); circles.push([x, z, .36]); }
  // wooden crates of fruit beside the door
  for (const [x, z, kinds] of [[-22.0, -79.0, 'apple'], [-22.0, -80.1, 'lemon']]) {
    cb(I, x, .15, z, .62, .3, .46, WOOD);
    for (let k = 0; k < 6; k++) { const fx = x - .18 + (k % 3) * .18, fz = z - .1 + Math.floor(k / 3) * .2; if (kinds === 'apple') ball(I, fx, .37, fz, .08, k % 2 ? '#e8463c' : '#ff6b5a'); else ball(I, fx, .36, fz, .08, k % 2 ? '#ffd84a' : '#ffe98a', .7); }
    circles.push([x, z, .36]);
  }
  // the tiered cake stand, and the little table it stands on: the cake's stand is at the shelf end
  cy(I, -23.2, 0, -81.6, .1, .75, WOOD_L); cy(I, -23.2, .75, -81.6, .55, .06, PINK_D, 14);
  cy(I, -23.2, .81, -81.6, .42, .05, CREAM, 14); cy(I, -23.2, .86, -81.6, .28, .05, PINK, 14); cy(I, -23.2, .91, -81.6, .14, .05, CREAM, 14);
  for (let k = 0; k < 6; k++) { const a = k * 1.05, x = -23.2 + Math.cos(a) * .3, z = -81.6 + Math.sin(a) * .3; cy(I, x, .96, z, .07, .05, CREAM, 6); ball(I, x, 1.03, z, .08, ['#ff8dbb', '#ffe23d', '#ffffff'][k % 3]); }
  circles.push([-23.2, -81.6, .6]);
  colliders.push({ x0: CB.x0, x1: CB.x1, z0: CB.z0, z1: CB.z1, y0: 0, y1: 2.4 });
  // a pink cushion chair by the counter end
  cb(I, -14.9, .42, -81.9, .6, .1, .6, PINK_D); cb(I, -14.9, .9, -82.2, .6, .5, .08, '#ffd6e5'); for (const a of [-.24, .24]) { cb(I, -14.9 + a, .2, -81.66, .07, .4, .07, WOOD_D); cb(I, -14.9 + a, .55, -82.2, .07, 1.1, .07, WOOD_D); }
  circles.push([-14.9, -81.9, .35]);
  // ---- the moving parts. Each one is its own small mesh, so only the working step moves.
  const hook = new T.Group(); hook.position.set(MX.x, 1.5, MX.z);   // the dough hook turns round in the mixer bowl
  { const H = new Mesher(); rod(H, [0, 0, 0], [.26, -.3, 0], .07, '#dcdcdc'); rod(H, [.26, -.3, 0], [.3, -.42, 0], .06, '#dcdcdc'); hook.add(new T.Mesh(H.build(), vc())); }
  IG.add(hook);
  // the cakes in the oven, rising in the glow while they bake
  const ovenCakes = new T.Mesh(new T.BufferGeometry(), ctx.flowerMat); ovenCakes.visible = false; IG.add(ovenCakes);
  // the tray's sweets: shown as they lie
  const trayMesh = new T.Mesh(new T.BufferGeometry(), ctx.flowerMat); trayMesh.visible = false; IG.add(trayMesh);
  const TRAY = { x: -15.35, z: -78.9, y: 1.03 };
  // the oven glow and the warm windows: their colour warms with the night
  const GLOW_MAT = new T.MeshLambertMaterial({ vertexColors: true, emissive: new T.Color('#ff7a2a'), emissiveIntensity: .2 });
  const glowMesh = new T.Mesh(GLOW.build(), GLOW_MAT); root.add(glowMesh);
  const WIN_MAT = new T.MeshLambertMaterial({ vertexColors: true, color: '#ffffff', emissive: new T.Color('#ffb347'), emissiveIntensity: 0 });
  const winMesh = new T.Mesh(WINL.build(), WIN_MAT); root.add(winMesh); const shopWin = new T.Mesh(WINF.build(), WIN_MAT); root.add(shopWin);
  const GLASS = new T.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: .3, depthWrite: false, side: T.DoubleSide });
  const glass = new T.Mesh(GL.build(), GLASS); root.add(glass);
  // the sacks of flour: one instanced mesh, each with the word Flour on it
  const sackC = document.createElement('canvas'); sackC.width = 256; sackC.height = 256;
  { const g = sackC.getContext('2d'); g.fillStyle = '#fbf3df'; g.fillRect(0, 0, 256, 256);
    g.fillStyle = '#f7a8c4'; g.fillRect(0, 60, 256, 26); g.fillRect(0, 170, 256, 26);
    g.fillStyle = '#6b3a24'; g.font = '600 62px Fredoka, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Flour', 128, 128); }
  const sackTex = ctx.canvasTex(sackC);
  const SACKS = new T.InstancedMesh(new T.SphereGeometry(1, 16, 10), new T.MeshLambertMaterial({ map: sackTex }), 3);
  [[-24.4, -79.4], [-23.5, -79.1], [-24.1, -80.3]].forEach(([x, z], i) => { tmpM.compose(new T.Vector3(x, .27, z), ID_Q, new T.Vector3(.34, .27, .34)); SACKS.setMatrixAt(i, tmpM); });
  SACKS.frustumCulled = false; IG.add(SACKS);
  // the blackboard: 'Today: muffins and cakes' with a chalk drawing
  const boardC = document.createElement('canvas'); boardC.width = 512; boardC.height = 170;
  { const g = boardC.getContext('2d'); g.fillStyle = '#2f4a3a'; g.fillRect(0, 0, 512, 170);
    g.fillStyle = '#f7f3e8'; g.font = '600 38px Fredoka, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText('Today:', 24, 50); g.fillText('muffins and cakes', 24, 110);
    g.strokeStyle = '#f7f3e8'; g.lineWidth = 4; g.beginPath(); g.ellipse(430, 100, 52, 30, 0, 0, Math.PI * 2); g.stroke(); g.beginPath(); g.ellipse(430, 80, 30, 18, 0, Math.PI, 0); g.stroke(); g.fillStyle = '#ff8dbb'; g.fillRect(400, 40, 60, 10); }
  const boardTex = ctx.canvasTex(boardC);
  const BQ = new Quads(); BQ.quad([-21.8, 1.1, IN.z0 + .09], [-18.0, 1.1, IN.z0 + .09], [-18.0, 2.2, IN.z0 + .09], [-21.8, 2.2, IN.z0 + .09], [0, 0, 1]);
  const boardMesh = new T.Mesh(BQ.build(), new T.MeshLambertMaterial({ map: boardTex })); IG.add(boardMesh);
  // the same blackboard on the easel and the big sign, outside (their pictures are drawn here)
  const EQ = new Quads(); EQ.quad([-18.5, .8, -71.36], [-17.3, .8, -71.36], [-17.3, 1.25, -71.36], [-18.5, 1.25, -71.36], [0, 0, 1]);
  root.add(new T.Mesh(EQ.build(), new T.MeshLambertMaterial({ map: boardTex })));
  const bigC = document.createElement('canvas'); bigC.width = 1040; bigC.height = 240;
  { const g = bigC.getContext('2d'); g.fillStyle = PINK; g.fillRect(0, 0, 1040, 240);
    g.fillStyle = '#fff3dd'; g.beginPath(); g.roundRect(14, 14, 1012, 212, 60); g.fill();
    g.fillStyle = '#6b3a24'; g.font = '700 170px Fredoka, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Bakery', 500, 128);
    g.fillStyle = '#d9a56a'; g.beginPath(); g.moveTo(838, 200); g.lineTo(862, 110); g.lineTo(966, 110); g.lineTo(990, 200); g.closePath(); g.fill();
    g.fillStyle = '#fff1d6'; g.beginPath(); g.ellipse(914, 108, 50, 40, 0, Math.PI, 0); g.fill(); g.fillStyle = '#3f4fb5'; g.beginPath(); g.arc(898, 96, 8, 0, 7); g.arc(930, 100, 8, 0, 7); g.fill(); }
  const bigTex = ctx.canvasTex(bigC);
  const BG = new Quads(); BG.quad([-33.8, 1.75, -71.18], [-28.6, 1.75, -71.18], [-28.6, 2.95, -71.18], [-33.8, 2.95, -71.18], [0, 0, 1]);
  root.add(new T.Mesh(BG.build(), new T.MeshLambertMaterial({ map: bigTex })));
  // the steam from the chimney, while the oven is on
  const steamMat = new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .75, depthWrite: false });
  const steam = new T.InstancedMesh(new T.IcosahedronGeometry(.5, 0), steamMat, 8);
  steam.count = 8; steam.frustumCulled = false; steam.visible = false; root.add(steam);
  // the wall and the roof, the fence, the yard, the oven: the outside is always drawn
  root.add(new T.Mesh(O.build(), vc()));
  IG.add(new T.Mesh(I.build(), insideMat));

  // ================= THE WHEAT: six patches of 90 plants each, one instanced mesh of stalks with ears that sway.
  // Each patch ripens in 120 s of playing: green and short, then tall and golden.
  const PATCHES = F.PATCHES, PX_N = 15, PZ_N = 6, PER = PX_N * PZ_N, NW = PATCHES * PER;
  const plant = new Mesher();
  plant.add(new T.CylinderGeometry(.01, .016, 1, 4, 1, true).translate(0, .5, 0), undefined, '#ffffff');        // the stalk
  plant.add(new T.IcosahedronGeometry(.045, 0).scale(.8, 1.9, .8).translate(0, 1.07, 0), undefined, '#ffffff');  // the ear of grains
  const wheat = new T.InstancedMesh(plant.build(), new T.MeshLambertMaterial({ vertexColors: true }), NW);
  wheat.computeBoundingSphere(); wheat.boundingSphere.center.set(-33.4, .6, -82); wheat.boundingSphere.radius = 9.5; root.add(wheat); // where the field is, so it isn't drawn behind you
  const wheatNear = wheat.geometry, far = new Mesher();   // from further away: a thin stalk and a simple ear
  far.add(new T.PlaneGeometry(.035, 1).translate(0, .5, 0), undefined, '#ffffff'); far.add(new T.ConeGeometry(.045, .2, 3, 1, true).translate(0, 1.07, 0), undefined, '#ffffff');
  const wheatFar = far.build();
  const patchZ = p => -87.2 + p * 2.05;
  const sw = new Float32Array(NW * 3);   // each plant: its base x and z, and its own height factor
  for (let p = 0; p < PATCHES; p++) for (let i = 0; i < PX_N; i++) for (let k = 0; k < PZ_N; k++) {
    const n = (p * PX_N + i) * PZ_N + k;
    sw[n * 3] = -36.7 + i * .47; sw[n * 3 + 1] = patchZ(p) + (k - 2.5) * .22; sw[n * 3 + 2] = .9 + .2 * (((n * 9301 + 49297) % 233280) / 233280);
  }
  const lastG = Array(PATCHES).fill(-1), tmpC = new T.Color(), tmpP = new T.Vector3(), tmpQ = new T.Quaternion(), tmpS = new T.Vector3();
  const GOLDS = [new T.Color('#f2c14e'), new T.Color('#e9a93a'), new T.Color('#f7d36a')];
  const paintPatch = (p, g) => {             // pale stubble, then green, then two or three golds when ripe
    for (let j = 0; j < PER; j++) {
      const n = p * PER + j;
      if (g < .5) tmpC.copy(WHEAT_C.stub).lerp(WHEAT_C.green, g * 2);
      else tmpC.copy(WHEAT_C.green).lerp(GOLDS[(j * 7) % 3], (g - .5) * 2);
      wheat.setColorAt(n, tmpC);
    }
    wheat.instanceColor.needsUpdate = true;
  };
  for (let n = 0; n < NW; n++) wheat.setColorAt(n, WHEAT_C.stub);

  // the wheat target: a ripe patch gives flour
  const wheatT = Array.from({ length: PATCHES }, (_, p) => ({
    at: [-33.2, .6, patchZ(p)], r: 3.2, cone: 1.2, label: 'Harvest', title: 'Wheat', sub: 'Flour for the bakery: 2 flour',
    act: () => harvestPatch(p)
  }));
  // ================= THE TABLE TARGET: the page is opened here
  const tableT = {
    at: [-20, 1.2, -83], r: 3.2, cone: .8,
    get label() { return st().batch ? 'Baking' : 'Bake'; },
    title: 'Bakery',
    get sub() {
      const S = st();
      if (S.batch) return `${F.STEPS[F.stepIndex(S.batch.t)]}: ${secs(S.batch.t)} to go`;
      if (S.tray) return 'Take the sweets off the tray first';
      return 'Muffins and cakes from flour, eggs and milk';
    },
    act: () => ctx.ui.open('bake')
  };
  const trayT = {
    at: [TRAY.x, 1.0, TRAY.z], r: 2.6, cone: 1.0, label: 'Take',
    get title() { const S = st(); return S.tray ? `${S.tray.n} ${F.trayName(S.tray)}` : 'Tray'; },
    sub: 'Put them in a bouquet, or send them to the workbench',
    act: () => actions.take()
  };
  const live = [];

  // ================= THE DATA SIDE: the wheat, the batch and the tray, with their drawing
  const ovenItems = () => { const S = st(); return S.batch && F.stepIndex(S.batch.t) >= 1 ? Array.from({ length: F.batchSize(F.sortOf(S.batch.id)) }, () => ({ id: S.batch.id })) : []; };
  let ovenKey = '', trayKey = '';
  const drawOven = () => {                 // the cakes in the oven: rebuilt only when the batch changes
    const items = ovenItems(), key = items.length ? items[0].id + items.length : '';
    if (key === ovenKey) return; ovenKey = key;
    ovenCakes.geometry.dispose();
    if (items.length) { const M = new Mesher(); [[-24.5, -86.4], [-23.7, -86.4], [-24.5, -85.6], [-23.7, -85.6]].forEach(([x, z], i) => sweetAt(M, items[0].id, x, .26, z, .5, i)); ovenCakes.geometry = M.build(); }
    else ovenCakes.geometry = new T.BufferGeometry();
    ovenCakes.scale.set(1, 1, 1); ovenCakes.position.set(0, 0, 0);
    ovenCakes.visible = items.length > 0;
  };
  const drawTray = () => {
    const S = st(), key = S.tray ? S.tray.id + S.tray.n : '';
    if (key === trayKey) return; trayKey = key;
    trayMesh.geometry.dispose();
    trayMesh.geometry = S.tray ? lyingFlowers(Array.from({ length: S.tray.n }, () => ({ id: S.tray.id })), [{ x0: TRAY.x - .42, x1: TRAY.x + .42, z0: TRAY.z - .28, z1: TRAY.z + .28, y: TRAY.y }]) : new T.BufferGeometry();
    trayMesh.visible = !!S.tray;
  };
  const harvestPatch = p => {
    const S = st(), r = F.harvest(S, p);
    if (!r.ok && r.full) return ctx.no('The flour is full. Use some first');
    if (!r.ok) return;
    ctx.play('pick'); ctx.life.burst(-33.2, .8, patchZ(p), ['#f2c14e', '#ffe9a3', '#c79a5e'], 18, .5);
    ctx.ui.toast(`You got ${r.gain} flour. You have ${S.flour}`); ctx.changed();
  };

  // ================= THE PAGE: the two tabs, the four kinds, what it needs, and the oven while it bakes
  const PCT = Math.round((D.BUNDLE.full - 1) * 100);
  let lastH = null;
    function pageHtml(h) {
    lastH = h;
    const S = st(), farm = farmOf(), hand = ctx.S.hand, table = ctx.S.table;
    const sort = S.sort, kind = S.kind, id = `${sort}.${kind}`, R = F.RECIPE[sort], n = F.needs(S, farm, hand, table);
    const bad = F.problem(S, farm, hand, table), busy = !!S.batch;
    const tabs = F.SORTS.map(s => `<button class="bk-tab${s === sort ? ' on' : ''}" data-a="bake.sort:${s}" aria-pressed="${s === sort}">${SORT_NAME[s]}</button>`).join('');
    const kinds = F.kindsOf(sort).map(k => { const on = k === id; return `<button class="bk-kind${on ? ' on' : ''}" data-a="bake.kind:${k.split('.')[1]}" aria-pressed="${on}">${h.icon(k)}<b>${D.TREATS[k].name}</b><span>${h.money(D.TREATS[k].value)}</span></button>`; }).join('');
    const row = (key, need, have, ok) => `<div class="bk-need ${ok ? 'ok' : 'no'}">${ICON_OF[key].replace('<svg', '<svg class="bk-ic"')}<span><b>${need}</b> ${WORDS[key].toLowerCase()} <small>you have ${have}</small></span></div>`;
    const needRows = row('flour', n.flour.need, n.flour.have, n.flour.ok) + row('eggs', n.eggs.need, n.eggs.have, n.eggs.ok) + row('milk', n.milk.need, n.milk.have, n.milk.ok)
      + (n.choco.need ? row('choco', n.choco.need, n.choco.have, n.choco.ok) : '');
    const missing = !busy && bad && bad !== `Take the ${D.BAKES[sort].many} off the tray first` ? `<p class="bk-warn">${h.esc(bad)}</p>` : '';
    const makeText = busy ? 'Baking…' : S.tray ? 'Take the tray first' : `Bake ${R.n} ${D.BAKES[sort].many}`;
    const oven = !busy ? '' : `<div class="bk-busy"><div class="bk-round"><div class="bk-rise" data-bk="rise" style="transform:translateY(${Math.round((1 - F.stepAt(S.batch.t).done) * 100)}%)">${h.icon(S.batch.id)}</div></div>
        <b>${h.esc(D.TREATS[S.batch.id].many)}</b>
        <div class="bk-bar"><i data-bk="bar" style="width:${Math.round(F.stepAt(S.batch.t).done * 100)}%"></i></div>
        <p><span data-bk="step">${F.STEPS[F.stepIndex(S.batch.t)]}</span> · <span data-bk="secs">${secs(S.batch.t)}</span> to go</p></div>`;
    const tray = S.tray ? `<section class="box bk-busy"><h3>On the tray</h3><div class="bk-tray">${Array.from({ length: S.tray.n }, () => h.icon(S.tray.id)).join('')}</div>
        <p>${S.tray.n} ${h.esc(F.trayName(S.tray))} ready</p>
        <div class="acts">${h.btn('bake.take', 'Take them', 'main')}${h.btn('bake.table', 'Send to the workbench', 'line')}${ctx.S.extra.cafe?.open ? h.btn('cafe.fromTray', 'Send to the café', 'line') : ''}</div></section>` : '';
    return `<div class="bk">
      <div class="bk-tabs" role="group" aria-label="What to bake">${tabs}</div>
      <div class="bk-grid">
        <section class="box"><h3>${SORT_NAME[sort]}</h3><div class="bk-kinds">${kinds}</div></section>
        <section class="box">${busy ? '<h3>In the oven</h3>' + oven : `<h3>What it needs</h3><div data-bk="needs">${needRows}</div>${missing}`}
          <div class="acts">${h.btn('bake.make', makeText, 'main', busy || !!S.tray || !!bad)}</div></section>
      </div>
      ${tray}
      <p class="bk-bundle">Flowers, chocolate and cake in one bouquet: ${PCT} % more</p>
    </div>`;
  }
  const pages = { bake: (arg, h) => ['Bakery', pageHtml(h)] };

  // the ticking: the open page's bar and numbers change in place, a few times a second
  let pageIn = 0, steamT = 0, lastStep = -1;
  const finish = () => {
    const S = st();
    ctx.life.burst(TRAY.x, 1.3, TRAY.z, ['#f7a8c4', '#fff1d6', '#ffd34d', '#ffffff'], 30, .6);
    ctx.play('ding'); ctx.ui.toast(`${S.tray.n} ${F.trayName(S.tray)} are ready on the tray`);
    drawTray(); ctx.changed();
  };
  const actions = {
    sort(s) {
      if (!F.SORTS.includes(s)) return;
      const S = st(); S.sort = s; S.kind = Object.keys(D.BAKES[s].kinds)[0];
      ctx.play('place'); ctx.changed();
    },
    kind(k) {
      const S = st();
      if (!D.BAKES[S.sort].kinds[k]) return;
      S.kind = k; ctx.play('place'); ctx.changed();
    },
    make() {
      const S = st(), s = ctx.S;
      const r = F.startBake(S, farmOf(), s.hand, s.table);
      if (!r.ok) return ctx.no(r.why);
      s.hand = r.hand; s.table = r.table;
      ctx.play('place'); ctx.ui.toast(`Baking ${F.RECIPE[S.sort].n} ${D.TREATS[r.batch.id].many}`);
      drawOven(); ctx.changed();
    },
    take() {
      const S = st(), s = ctx.S;
      if (!S.tray) return ctx.no('The tray is empty');
      if (s.hand.length >= D.HAND_MAX) return ctx.no('Your hand is full');
      const r = F.trayToHand(S, s.hand, D.HAND_MAX);
      s.hand = r.into; ctx.play('pick');
      ctx.life.burst(TRAY.x, 1.3, TRAY.z, ['#f7a8c4', '#fff1d6', '#ffffff'], 16, .5);
      if (S.tray && s.hand.length >= D.HAND_MAX) ctx.ui.toast(`Your hand is full. ${S.tray.n} ${S.tray.n === 1 ? 'is' : 'are'} still on the tray`);
      ctx.changed();
    },
    table() {
      const S = st(), s = ctx.S;
      if (!S.tray) return ctx.no('The tray is empty');
      const r = F.trayToTable(S, s.table, D.TABLE_MAX);
      if (!r.took) return ctx.no('The table is full');
      s.table = r.into; ctx.play('place'); ctx.changed();
    }
  };

  // ================= THE UPDATE: every frame
  const P = ctx.P, field = { x: -33.2, z: -82 }, shopC = { x: CX, z: CZ };
  const ray = new T.Vector3();
  // the wheat: the stalks sway, and the colour and height follow how ripe each patch is
  function updateWheat(t, dt, playing, S) {
    if (Math.hypot(P.x - field.x, P.z - field.z) > 45) return;
    for (let p = 0; p < PATCHES; p++) {
      const g = F.ripeness(S.wheat[p]);
      if (Math.abs(g - lastG[p]) > .004) { lastG[p] = g; paintPatch(p, g); }
      const H = .3 + .7 * g;
      for (let j = 0; j < PER; j++) {
        const n = p * PER + j, x = sw[n * 3], z = sw[n * 3 + 1], h = H * sw[n * 3 + 2];
        const sx = Math.sin(t * 1.6 + x * .8 + z * .5) * .06 * (.3 + g), sz = Math.sin(t * 1.3 + z * .9) * .05 * (.3 + g);
        tmpP.set(x, 0, z); tmpQ.setFromEuler(new T.Euler(sz, 0, sx)); tmpS.set(1, h, 1);
        tmpM.compose(tmpP, tmpQ, tmpS); wheat.setMatrixAt(n, tmpM);
      }
    }
    wheat.instanceMatrix.needsUpdate = true;
  }

  const rowPill = document.createElement('div'); rowPill.className = 'bk-row';
  rowPill.innerHTML = [['flour', FLOUR_SVG], ['eggs', EGG_SVG], ['milk', MILK_SVG], ['choco', CHOCO_SVG]].map(([k, svg]) => `<span>${svg}<b data-k="${k}">0</b></span>`).join('');
  hudRow().append(rowPill);
  let rowKey = '';
  const drawRow = S => {
    const f = farmOf(), c = F.chocoCount(ctx.S.hand, ctx.S.table), key = `${S.flour}|${f.eggs}|${f.milk}|${c}`;
    if (key === rowKey) return; rowKey = key;
    rowPill.querySelector('[data-k=flour]').textContent = S.flour; rowPill.querySelector('[data-k=eggs]').textContent = f.eggs;
    rowPill.querySelector('[data-k=milk]').textContent = f.milk; rowPill.querySelector('[data-k=choco]').textContent = c;
  };

  return {
    update(dt, t, playing) {
      const S = st(), d = Math.min(dt, .25);
      // the inside is only drawn close by
      IG.visible = Math.hypot(P.x - CX, P.z - CZ) < 20;
      const night = sky.night;
      // the light inside and the warm glow of the oven, the lantern and the case at night
      GLOW_MAT.emissiveIntensity = .15 + night * .35 + (S.batch ? .2 + .15 * Math.sin(t * 6) : 0);
      shopWin.visible = night > .3 && P.z > z1; WIN_MAT.emissiveIntensity = night * 1.5;                                    // the windows glow warm at night
      insideMat.emissive.copy(EMIT_NIGHT).multiplyScalar(night);               // cosy light inside at night
      // wheat, and how it grows while playing
      if (playing) F.growWheat(S, d);
      const away = Math.hypot(P.x + 33.4, P.z + 82); wheat.visible = away < 75 && P.z < 9; const wg = away < 17 ? wheatNear : wheatFar; if (wheat.geometry !== wg) wheat.geometry = wg;
      updateWheat(t, dt, playing, S);
      // the batch: the steps, the oven's bell after Baking, and the sweets on the tray at the end
      if (playing && S.batch) {
        const r = F.tick(S, d);
        if (r.baked) { ctx.play('bell'); }
        if (r.done) { finish(); return; }
        if ((pageIn -= dt) <= 0) {
          pageIn = .25;
          const el = document.querySelector('[data-bk="bar"]');
          if (el) {
            const p = F.stepAt(S.batch.t);
            el.style.width = `${Math.round(p.done * 100)}%`;
            document.querySelector('[data-bk="rise"]').style.transform = `translateY(${Math.round((1 - p.done) * 100)}%)`;
            document.querySelector('[data-bk="step"]').textContent = p.name;
            document.querySelector('[data-bk="secs"]').textContent = secs(S.batch.t);
          }
        }
      }
      const k = S.batch ? F.stepIndex(S.batch.t) : -1;
      if (k !== lastStep) { lastStep = k; drawOven(); }
      // the dough hook turns while the dough is mixed; the cakes rise in the oven from Baking on
      if (k === 0) hook.rotation.y += dt * 4;
      if (k >= 1 && S.batch) {           // the cakes grow up from the oven floor as they bake
        const g = .35 + .65 * Math.min(1, Math.max(0, (F.stepAt(S.batch.t).done - 1 / 3) / (2 / 3)));
        ovenCakes.scale.set(1, g, 1); ovenCakes.position.y = .3 * (1 - g);
      }
      drawTray();
      // the steam from the chimney, while the oven bakes
      steam.visible = !!S.batch && k >= 1;
      if (steam.visible) {
        steamT += dt;
        for (let i = 0; i < 8; i++) {
          const u = (steamT * .45 + i / 8) % 1;
          tmpP.set(CHIM.x + Math.sin(steamT * .7 + i) * .25 * u, 9.1 + u * 3.2, CHIM.z);
          tmpS.setScalar(.35 + u * .9); tmpM.compose(tmpP, ID_Q, tmpS); steam.setMatrixAt(i, tmpM);
        }
        steam.instanceMatrix.needsUpdate = true;
      }
      // the first visit: a banner on the bakery's land
      if (!S.seen && playing && ctx.ready && inLand(P.x, P.z) && !ctx.ui.isOpen()) { S.seen = true; ctx.ui.banner('Your bakery!', 'Eggs, milk and flour make muffins and cakes'); ctx.changed(); }
      // the row at the top: flour, eggs, milk and chocolates, only on the bakery's land
      const on = inLand(P.x, P.z) && !ctx.inShop();
      rowPill.classList.toggle('on', on);
      if (on) drawRow(S);
    },
    refresh() {
      ovenKey = ''; trayKey = '';
      drawOven(); drawTray(); lastG.fill(-1);
    },
    targets() {
      live.length = 0;
      const S = st();
      live.push(tableT);
      for (let p = 0; p < PATCHES; p++) if (S.wheat[p] <= 0) live.push(wheatT[p]);
      if (S.tray) live.push(trayT);
      return live;
    },
    goal() { return null; },
    pages,
    actions
  };
}
