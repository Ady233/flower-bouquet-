// The windmill with the mini chocolate factory inside. Milk and cocoa beans come from the farm; the machines make chocolate in six.
// The rules are in f-choco-data.js. See FEATURES.md for what a feature can do.
import * as T from '../vendor/three.js';
import { Mesher } from './mesher.js';
import { lyingFlowers } from './flowers3d.js';
import * as D from './data.js';
import { sky } from './sky.js';
import * as F from './f-choco-data.js';

export const css = `
.cho { display: grid; gap: 8px; width: 100%; max-width: 860px; margin: 0 auto; text-align: left; }
.cho-grid { display: grid; grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr); gap: 8px; align-items: start; }
.cho-disc { width: 112px; height: 112px; margin: 0 auto 8px; border-radius: 50%; border: 4px solid #fff; box-shadow: 0 4px 14px rgba(60, 30, 10, .25); transition: background .2s; }
.cho-name { font-size: 28px; font-weight: 800; line-height: 1.05; text-align: center; color: #4a2616; }
.cho-pct { margin: 2px 0 10px; text-align: center; font-size: 16px; font-weight: 600; }
.cho-track { position: relative; padding-bottom: 22px; }
.cho-range { display: block; width: 100%; height: 44px; margin: 0; background: transparent; -webkit-appearance: none; appearance: none; touch-action: none; cursor: pointer; }
.cho-range:focus-visible { outline: 3px solid #e8638f; outline-offset: 2px; border-radius: 10px; }
.cho-range::-webkit-slider-runnable-track { height: 16px; border-radius: 8px; border: 2px solid #fff; background: linear-gradient(90deg, #f6ead6 0 30%, #c79a68 30% 60%, #4a2616 60% 100%); }
.cho-range::-webkit-slider-thumb { -webkit-appearance: none; appearance: none; width: 34px; height: 34px; margin-top: -11px; border-radius: 50%; background: #fff; border: 4px solid #6b3f1f; box-shadow: 0 2px 6px rgba(0, 0, 0, .3); }
.cho-range::-moz-range-track { height: 16px; border-radius: 8px; border: 2px solid #fff; background: linear-gradient(90deg, #f6ead6 0 30%, #c79a68 30% 60%, #4a2616 60% 100%); }
.cho-range::-moz-range-thumb { width: 30px; height: 30px; border-radius: 50%; background: #fff; border: 4px solid #6b3f1f; }
.cho-tick { position: absolute; top: 10px; width: 2px; height: 24px; background: #6b3f1f; opacity: .6; pointer-events: none; }
.cho-zones { position: absolute; left: 0; right: 0; bottom: 0; height: 20px; font-size: 13px; font-weight: 700; color: #6b3f1f; pointer-events: none; }
.cho-zones span { position: absolute; transform: translateX(-50%); white-space: nowrap; }
.cho-shapes { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 6px; }
.cho-shape { display: grid; justify-items: center; gap: 2px; padding: 6px 4px; min-height: 80px; border-radius: 14px; border: 2px solid #f0d2b8; background: #fff; font: inherit; color: inherit; }
.cho-shape.on { border-color: #8b5a2b; background: #fbeee0; }
.cho-shape img { width: 48px; height: 48px; }
.cho-shape b { font-size: 13px; }
.cho-need { display: flex; align-items: center; gap: 8px; min-height: 30px; font-size: 16px; }
.cho-need.ok { color: #2f7a43; }
.cho-need.no { color: #b00040; font-weight: 700; }
.cho-need small { font-size: 13px; opacity: .85; }
.cho-ic { width: 24px; height: 24px; flex: none; }
.cho-warn { margin: 0; color: #b00040; font-weight: 700; }
.cho-bar { height: 18px; border-radius: 9px; border: 2px solid #fff; background: #f3e1d3; overflow: hidden; }
.cho-bar i { display: block; height: 100%; width: 0; background: linear-gradient(90deg, #c79a68, #6b3f1f); }
.cho-tray { display: flex; flex-wrap: wrap; gap: 4px; }
.cho-tray img { width: 44px; height: 44px; }
.cho-bundle { display: flex; gap: 10px; align-items: center; margin: 0; font-size: 16px; font-weight: 600; color: #7a4a2a; }
.cho-pair { display: flex; gap: 2px; flex: none; }
.cho-pair img { width: 40px; height: 40px; }
.cho-busy { margin-top: 8px; font-size: 15px; }
.cho-busy p { margin: 4px 0 0; }
.cho-busy .cho-bar { margin-top: 4px; }
/* A short screen (phone sideways): smaller picture and buttons, so the slider and the Make button fit */
@media (max-height: 460px) {
  .cho-disc { width: 72px; height: 72px; margin-bottom: 2px; }
  .cho-name { font-size: 22px; }
  .cho-pct { margin: 0 0 4px; font-size: 15px; }
  .cho-shape { min-height: 62px; padding: 4px 2px; }
  .cho-shape img { width: 36px; height: 36px; }
  .cho-need { min-height: 24px; font-size: 15px; }
  .cho-bundle { font-size: 14px; }
  .cho-grid .box { padding: 8px 10px; }
}
@media (orientation: portrait) {
  .cho-grid { grid-template-columns: 1fr; }
}`;

const SHAPE_NAME = { heart: 'Heart', bar: 'Bar', truffle: 'Truffle', flower: 'Flower' };
const TAU = Math.PI * 2;
// Colours of the melted chocolate from 0 % cocoa (cream) to 100 % (dark brown). The stops are [percent, [r, g, b]].
const STOPS = [[0, [246, 234, 214]], [35, [199, 154, 104]], [60, [122, 74, 42]], [100, [59, 32, 18]]];
// The cocoa each kind of chocolate is made from, for its colour in the mixer.
const KIND_COCOA = { white: 10, milk: 45, dark: 85 };
// The colour of a mix, as '#rrggbb'.
export function hexAt(cocoa) {
  const c = Math.min(100, Math.max(0, cocoa));
  for (let i = 1; i < STOPS.length; i++) {
    if (c <= STOPS[i][0]) {
      const [a0, ca] = STOPS[i - 1], [a1, cb] = STOPS[i], t = (c - a0) / (a1 - a0);
      return '#' + ca.map((v, j) => Math.round(v + (cb[j] - v) * t).toString(16).padStart(2, '0')).join('');
    }
  }
  return '#3b2012';
}

// What the chocolate in the page is made from: a cocoa percentage is known, but a batch only has its kind.
const colourOf = (cocoa, batch) => hexAt(batch ? KIND_COCOA[batch.id.split('.')[1]] ?? 50 : cocoa);

// The little bean and milk drop next to each need.
const BEAN = '<svg class="cho-ic" viewBox="0 0 24 24" aria-hidden="true"><ellipse cx="12" cy="12" rx="9" ry="6.5" transform="rotate(-30 12 12)" fill="#6b3f1f"/><path d="M6 14 Q12 7 18 9" stroke="#f3d9b8" stroke-width="1.6" fill="none"/></svg>';
const MILK = '<svg class="cho-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5 C16 8.5 18 11.5 18 14.5 a6 6 0 0 1 -12 0 C6 11.5 8 8.5 12 2.5Z" fill="#ffffff" stroke="#8f9cab" stroke-width="1.2"/></svg>';

// The rows that say what one batch needs, and whether the farm has it.
function needsHtml(S, farm) {
  const n = F.needs(S.cocoa, farm);
  const row = (x, icon, label) => `<div class="cho-need ${x.ok ? 'ok' : 'no'}">${icon}<span><b>${x.need}</b> ${label} <small>you have ${x.have}</small></span></div>`;
  return row(n.beans, BEAN, 'cocoa beans') + row(n.milk, MILK, 'milk') + (n.ok ? '' : '<p class="cho-warn">Get milk and cocoa at your farm</p>');
}
// The round picture of the melted chocolate, with a little shine on it.
const discBg = cocoa => `radial-gradient(circle at 34% 30%, rgba(255, 255, 255, .45), rgba(255, 255, 255, 0) 38%), ${hexAt(cocoa)}`;
// How many seconds are left, as text.
const secs = t => `${Math.max(0, Math.ceil(t))} s`;

export function make(ctx) {
  const root = new T.Group();
  root.name = 'choco-windmill';
  ctx.scene.add(root);
  const C = D.MILL, cx = C.x, cz = C.z;      // the middle of the windmill on the ground
  const st = () => ctx.S.extra.choco;         // read fresh: a backup can replace the save
  const farmOf = () => ctx.S.extra.farm || { milk: 0, beans: 0, eggs: 0 };

  // ---- small helpers that add shapes to a Mesher. Every shape needs a colour: the mesher has no vertex colours to fall back on.
  const UNIT = new T.BoxGeometry(1, 1, 1);
  const put = (M, geo, x, y, z, color, rot = [0, 0, 0], sc = [1, 1, 1]) =>
    M.add(geo, new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(...rot)), new T.Vector3(...sc)), color);
  // A cylinder standing on y (y is its bottom). open: no lids.
  const cyl = (M, rt, rb, h, seg, x, y, z, color, open = false, a0 = 0, al = TAU) =>
    put(M, new T.CylinderGeometry(rt, rb, h, seg, 1, open, a0, al), x, y + h / 2, z, color);
  // A thin bar from a to b: spars, pipes and rungs. a and b are [x, y, z].
  const rod = (M, a, b, th, color) => {
    const d = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), len = d.length();
    const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(1, 0, 0), d.clone().normalize());
    M.add(UNIT, new T.Matrix4().compose(new T.Vector3((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), q, new T.Vector3(len, th, th)), color);
  };
  // A flat four-cornered panel, facing +z. Used for the cloth of the sails.
  const panel = (M, pts, color) => {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(pts.flat()), 3));
    g.setAttribute('normal', new T.BufferAttribute(new Float32Array(pts.flatMap(() => [0, 0, 1])), 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    M.add(g, undefined, color);
  };
  const vcMat = () => new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  // Stone and wood colours.
  const CREAM = ['#f2ead9', '#ebe2cc', '#f7f1e3', '#e6dcc4'], STONE_DARK = '#d9ceb6', WOOD = '#b98a56', WOOD_D = '#8a5e36', CHOC = '#7b4a2a', CHOC_D = '#5a3420';
  const BRICK = '#a2563b', GREY = '#9aa3a0', COPPER = '#c0793f', STEEL = '#b9c3c9', SILVER = '#dfe6ec', WARM = '#fff1c9';

  // ================= OUTSIDE: the mill, the yard and the fence, all in one static mesh
  const outM = new Mesher(), sailM = new Mesher(), winM = new Mesher(), inM = new Mesher();
  const R = 7, DOOR = .2166, DOOR_TOP = 2.8, BASE_TOP = 4.4;   // the base is a round wall of radius 7; the doorway is about 3 m wide
  // The round base. Its gap is on the garden side (+z, where the angle is 0). Two rings: the lower one has the gap, the upper one is whole.
  cyl(outM, R, R, DOOR_TOP, 40, cx, 0, cz, CREAM[0], true, DOOR, TAU - 2 * DOOR);
  cyl(outM, R, R, BASE_TOP - DOOR_TOP, 40, cx, DOOR_TOP, cz, CREAM[1], true);
  cyl(outM, R, R, .2, 40, cx, BASE_TOP, cz, STONE_DARK);          // the ceiling of the room, and the floor of the tower
  // Single stones on the wall, in rows that go up with each other, none in the doorway.
  for (let row = 0; row < 5; row++) {
    const y = .12 + row * .86;
    for (let i = 0; i < 22; i++) {
      const th = (i + (row % 2) * .5) / 22 * TAU, a = Math.atan2(Math.sin(th), Math.cos(th));
      if (Math.abs(a) < DOOR + .3 && y < DOOR_TOP + .3) continue;
      const w = .7 + ((i * 7 + row * 3) % 5) * .08;
      outM.box(cx + (R + .1) * Math.sin(a), y, cz + (R + .1) * Math.cos(a), w, .6, .14, CREAM[(i + row) % CREAM.length], a); // sits outside the wall, so its inner face stays hidden
    }
  }
  // The doorway: a round top in stone, and a short jamb on each side.
  put(outM, new T.TorusGeometry(1.55, .18, 8, 18, Math.PI), cx, 1.25, cz + R + .03, STONE_DARK);
  for (const s of [-1, 1]) outM.box(cx + s * 1.6, 0, cz + R + .03, .36, 1.25, .36, STONE_DARK);
  // The tower tapers from radius 5 at the bottom to 3.9 at the top, and has bands of wood.
  const rAt = y => 5 - (y - BASE_TOP) * (1.1 / 9.4);
  put(outM, new T.CylinderGeometry(3.9, 5, 9.4, 18), cx, BASE_TOP + 4.7, cz, WOOD);
  for (const y of [5.6, 7.3, 12.2]) put(outM, new T.CylinderGeometry(rAt(y) + .06, rAt(y) + .06, .12, 18, 1, false), cx, y, cz, WOOD_D);
  // The gallery round the tower, with a railing of posts and a rail on top.
  cyl(outM, 5.6, 5.6, .24, 24, cx, 9.0, cz, WOOD_D);
  for (let i = 0; i < 20; i++) { const a = i / 20 * TAU; outM.box(cx + 5.5 * Math.sin(a), 9.24, cz + 5.5 * Math.cos(a), .09, 1, .09, WOOD_D); }
  cyl(outM, 5.55, 5.55, .08, 24, cx, 10.2, cz, WOOD_D, true);
  // The shaft of the sails comes out of the tower at the front, and the cap is chocolate brown.
  put(outM, new T.CylinderGeometry(.3, .3, 2.6, 10), cx, 12.8, cz + 5.1, WOOD_D, [Math.PI / 2, 0, 0]);
  put(outM, new T.ConeGeometry(4.3, 2.4, 20), cx, 15.2, cz, CHOC);
  cyl(outM, .12, .12, .7, 8, cx, 16.4, cz, CHOC_D);
  cyl(outM, .3, .3, 3.9, 10, cx + 2.2, 13.6, cz - 2.2, BRICK);                 // the chimney: steam comes out of the top
  // The windows of the tower and the base. Their colour changes to warm light at night (see winMat).
  for (const y of [6.3, 7.9]) for (const a of [-2.4, -.8, .8, 2.4]) { const r = rAt(y) + .02; winM.box(cx + r * Math.sin(a), y, cz + r * Math.cos(a), .55, .8, .12, '#ffffff', a); }
  for (const a of [-2.3, -1.3, 1.3, 2.3, Math.PI]) winM.box(cx + (R + .02) * Math.sin(a), 3.0, cz + (R + .02) * Math.cos(a), .6, .8, .12, '#ffffff', a);

  // The yard in front of the door: a stone path, flower pots, a cocoa sack and a barrel.
  for (let i = 0; i < 6; i++) outM.box(cx + (i % 2 ? .22 : -.22), 0, -70.9 - i * .9, 1.2, .05, .7, i % 2 ? '#eadfca' : '#f5eee1');
  const pot = (x, z) => {
    cyl(outM, .38, .34, .42, 12, x, 0, z, '#c8643c');
    cyl(outM, .34, .34, .03, 12, x, .41, z, '#4a3326');
    for (let k = 0; k < 3; k++) outM.at(new T.IcosahedronGeometry(.3, 0), x + Math.cos(k * 2.1) * .16, .62 + k * .04, z + Math.sin(k * 2.1) * .16, k % 2 ? '#57ad4a' : '#3f9a45', 0, .9);
    outM.at(new T.IcosahedronGeometry(.13, 0), x - .08, .96, z + .06, '#ff8dbb');
    outM.at(new T.IcosahedronGeometry(.13, 0), x + .1, .92, z - .05, '#ffd34d');
    ctx.circles.push([x, z, .45]);
  };
  pot(cx - 5.2, -72.1); pot(cx + 5.4, -72.4);
  const sackGeo = new T.IcosahedronGeometry(.5, 1);
  put(outM, sackGeo, cx + 3.9, .4, -74.3, '#8a6a4a', [0, 0, 0], [1, .8, .9]);
  put(outM, sackGeo, cx + 4.5, .36, -73.7, '#9b7a55', [0, .6, 0], [.9, .75, .85]);
  ctx.circles.push([cx + 4.2, -74, .5]);
  cyl(outM, .42, .36, .9, 12, cx - 4.2, 0, -74.6, '#a87445');
  for (const y of [.18, .7]) cyl(outM, .43, .43, .06, 12, cx - 4.2, y, -74.6, '#5b4a3a');
  ctx.circles.push([cx - 4.2, -74.6, .45]);
  // The hedges on both sides of the yard close it in, from the fence to the mill. Bumps make them leafy.
  for (const x of [cx - 7.9, cx + 7.9]) {
    outM.box(x - .45, 0, -76.9, .9, .9, 13.4, '#4f9a45');
    for (let i = 0; i < 13; i++) put(outM, new T.IcosahedronGeometry(.55, 0), x, .9, -71 - i * 1.0, i % 2 ? '#5fae4c' : '#4a8f3f', [0, 0, 0], [1, .85, 1]);
    ctx.colliders.push({ x0: x - .45, x1: x + .45, z0: -83.6, z1: -70.2, y0: 0, y1: 2 });
  }
  // The round wall of the mill: a ring of round colliders just outside the base, with the doorway free.
  // The first ones next to the doorway are smaller, so the doorway stays 3 m wide and no gap is left in the wall.
  for (let th = DOOR + .05; th < TAU - DOOR - .05; th += .1) ctx.circles.push([cx + R * Math.sin(th), cz + R * Math.cos(th), th < DOOR + .15 || th > TAU - DOOR - .15 ? .3 : .45]);

  // The sails: four big lattice sails with cloth in front, on one rotating part.
  const rotor = new T.Group();
  rotor.position.set(cx, 12.8, cz + 6.4);       // in front of the gallery, so the sails never go through it
  const sailMat = vcMat();
  put(sailM, new T.CylinderGeometry(.5, .5, .55, 12), 0, 0, 0, '#e8d9b8', [Math.PI / 2, 0, 0]);
  const CLOTH = '#fbf7ee';
  for (let k = 0; k < 4; k++) {
    const a = k * Math.PI / 2, d = [Math.cos(a), Math.sin(a), 0], p = [-Math.sin(a), Math.cos(a), 0];
    const at = (s, w, z = 0) => [d[0] * s + p[0] * w, d[1] * s + p[1] * w, z];
    const H = .45, L = 4.2, W = .62;
    rod(sailM, at(H, 0), at(L, 0), .1, '#f7f4ee');                                  // the long spar
    rod(sailM, at(H, -W), at(L, -W), .07, '#ffffff');                               // the two rails
    rod(sailM, at(H, W), at(L, W), .07, '#ffffff');
    for (const s of [1.3, 2.2, 3.1, 4.0]) rod(sailM, at(s, -W), at(s, W), .07, '#ffffff'); // the rungs
    panel(sailM, [at(H, -W, .14), at(L, -W, .14), at(L, W, .14), at(H, W, .14)], CLOTH);
  }
  const rotorMesh = new T.Mesh(sailM.build(), sailMat);
  rotor.add(rotorMesh);
  const outside = new T.Group();
  outside.add(new T.Mesh(outM.build(), vcMat()), rotor);

  // The windows: their glass is dark by day and warm at night.
  const WIN_DAY = new T.Color('#5b5360'), WIN_NIGHT = new T.Color('#ffd27a');
  const winMat = new T.MeshBasicMaterial({ vertexColors: true, color: WIN_DAY.clone() });
  outside.add(new T.Mesh(winM.build(), winMat));

  // The sign over the door: 'Chocolate factory'.
  const sign = ctx.sign('Chocolate factory', 4, .78, '#fff6e8', CHOC);
  sign.children[0]?.removeFromParent();     // the back face is not needed: the sign is read from the yard
  sign.position.set(cx, 3.55, cz + R + .12);
  outside.add(sign);

  // The steam from the chimney: a few puffs that are only there while a batch is made.
  const puffMat = new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .7, depthWrite: false });
  const steam = new T.InstancedMesh(new T.IcosahedronGeometry(.5, 0), puffMat, 8);
  steam.count = 0; steam.frustumCulled = false;
  outside.add(steam);
  root.add(outside);

  // ================= INSIDE: one round room with the machines. Its group is hidden when the player is far away.
  const inside = new T.Group();
  root.add(inside);
  const insideMat = vcMat();
  const EMIT_DAY = new T.Color(0, 0, 0), EMIT_NIGHT = new T.Color(.5, .34, .12);
  insideMat.emissive = EMIT_DAY.clone();
  // floor of warm tiles, on a base disc so the lines between them are cream, not the ground
  cyl(inM, 6.98, 6.98, .02, 24, cx, 0, cz, '#e2c7a6');
  for (let i = -6; i <= 6; i++) for (let j = -6; j <= 6; j++) {
    const x = i * 1.1, z = j * 1.1;
    if (Math.hypot(x, z) > 6.2) continue;
    inM.box(cx + x, 0, cz + z, 1.04, .03, 1.04, (i + j) % 2 ? '#efd9bd' : '#dcb08a');
  }
  // wooden beams under the ceiling, across both ways
  for (const z of [-4.4, -2.2, 0, 2.2, 4.4]) inM.box(cx, 4.12, cz + z, 2 * Math.sqrt(6.1 ** 2 - z * z), .26, .26, WOOD_D);
  for (const x of [-4.4, -2.2, 0, 2.2, 4.4]) inM.box(cx + x, 4.12, cz, .26, .26, 2 * Math.sqrt(6.1 ** 2 - x * x), WOOD_D);
  // a lamp above the desk
  cyl(inM, .02, .02, 1.0, 5, cx, 3.4, cz, '#333333');
  put(inM, new T.IcosahedronGeometry(.3, 1), cx, 3.2, cz, WARM);
  // the control desk, with its panel and the big dial (the dial itself moves, see below)
  inM.box(cx, 0, cz, 2, .95, .9, WOOD);
  inM.box(cx, .95, cz - .38, 1.9, 1, .16, WOOD_D);
  // the roaster: a housing on the floor, and the copper drum on top (the drum moves)
  const RX = cx + 4, RZ = cz + 2.9;
  inM.box(RX, 0, RZ, 1.3, 1.3, 1, COPPER);
  // the grinder: a body with a hopper on top; the stone wheels sit between
  const GX = cx + 4.6, GZ = cz - .6;
  inM.box(GX, 0, GZ, 1.4, .9, 1.4, GREY);
  put(inM, new T.CylinderGeometry(.7, .3, .55, 14), GX, 1.3 + .275, GZ, GREY); // a hopper: wide at the top
  // the mixer: a copper bowl on a stand, with the chocolate in it (its own mesh, so it can change colour)
  const MX = cx + 3.25, MZ = cz - 3.25;
  inM.box(MX, 0, MZ, .9, .95, .9, GREY);
  cyl(inM, .62, .45, .75, 20, MX, .95, MZ, COPPER, true);
  // the moulds: a stand, the belt on top (moves), and the tray at the end of the belt
  const OX = cx - 2.9, OZ = cz - 3.6;
  inM.box(OX, 0, OZ, 1.9, .95, 1.1, GREY);
  inM.box(cx - 1.2, .95, OZ, 1.4, .06, 1.0, '#e9d7bd');
  // shelves on the left with boxes, and milk cans and sacks on the floor
  const SX = cx - 5.35, SZ = cz + .55;
  for (const y of [.05, .8, 1.55, 2.25]) inM.box(SX, y, SZ, .6, .05, 2.3, WOOD);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) inM.box(SX + .27 * sx, 0, SZ + 1.12 * sz, .06, 2.3, .06, WOOD_D);
  const BOXES = ['#d9a66b', '#c98a55', '#e7c28f', '#b98a56'];
  [[.05, -.6], [.05, .5], [.8, -.5], [.8, .6], [1.55, -.1]].forEach(([y, dz], i) => inM.box(SX, y + .05, SZ + dz, .42, .34, .42, BOXES[i % 4]));
  ctx.colliders.push({ x0: SX - .32, x1: SX + .32, z0: SZ - 1.2, z1: SZ + 1.2, y0: 0, y1: 2.3 });
  for (const [x, z] of [[-4.5, 2.5], [-4.5, 2.9], [-4.1, 3.1]]) {
    cyl(inM, .17, .17, .62, 10, cx + x, 0, cz + z, SILVER);
    cyl(inM, .12, .12, .04, 10, cx + x, .62, cz + z, STEEL);
    ctx.circles.push([cx + x, cz + z, .25]);
  }
  for (const [x, z] of [[2.5, 4.3], [3.0, 4.9]]) {
    put(inM, sackGeo, cx + x, .3, cz + z, '#8a6a4a', [0, 0, 0], [1, .75, .9]);
    ctx.circles.push([cx + x, cz + z, .5]);
  }
  cyl(inM, .4, .36, .9, 12, cx - 3.0, 0, cz + 4.2, '#a87445');
  for (const y of [.18, .7]) cyl(inM, .41, .41, .06, 12, cx - 3.0, y, cz + 4.2, '#5b4a3a');
  ctx.circles.push([cx - 3.0, cz + 4.2, .45]);
  // pipes: from the roaster over the grinder and the mixer to the moulds, up at 2.1 m
  const PIPE = STEEL, PH = 2.1;
  for (const [x, z, top] of [[RX, RZ, 2.0], [GX, GZ, 1.9], [MX, MZ, 1.7], [OX + .6, OZ, 1.0]]) rod(inM, [x, top, z], [x, PH, z], .12, PIPE);
  rod(inM, [RX, PH, RZ], [GX, PH, GZ], .12, PIPE);
  rod(inM, [GX, PH, GZ], [MX, PH, MZ], .12, PIPE);
  rod(inM, [MX, PH, MZ], [OX + .6, PH, OZ], .12, PIPE);
  // the colliders of the machines, the desk and the moulds
  ctx.colliders.push({ x0: cx - 1, x1: cx + 1, z0: cz - .48, z1: cz + .48, y0: 0, y1: 2 });
  ctx.colliders.push({ x0: RX - .7, x1: RX + .7, z0: RZ - .55, z1: RZ + .55, y0: 0, y1: 2 });
  ctx.colliders.push({ x0: OX - .95, x1: OX + .95, z0: OZ - .55, z1: OZ + .55, y0: 0, y1: 2 });
  ctx.circles.push([GX, GZ, .75], [MX, MZ, .7]);
  const insideStatic = new T.Mesh(inM.build(), insideMat);
  inside.add(insideStatic);

  // ---- the moving parts. Each has its own material, so the one that is working can glow.
  const machineMat = () => new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide, emissive: new T.Color(0, 0, 0) });
  // roaster drum: lies along x, spins about it
  const roastMat = machineMat(), roastPivot = new T.Group();
  roastPivot.position.set(RX, 1.65, RZ);
  { const M = new Mesher();
    put(M, new T.CylinderGeometry(.36, .36, 1.2, 16), 0, 0, 0, COPPER, [0, 0, Math.PI / 2]);
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; rod(M, [-.6, .4 * Math.cos(a), .4 * Math.sin(a)], [.6, .4 * Math.cos(a), .4 * Math.sin(a)], .06, '#e07b4f'); }
    roastPivot.add(new T.Mesh(M.build(), roastMat)); }
  inside.add(roastPivot);
  // grinder: two stone wheels on top of the body, spin about the vertical
  const grindMat = machineMat(), grindPivot = new T.Group();
  grindPivot.position.set(GX, 0, GZ);
  { const M = new Mesher();
    for (const y of [.9, 1.12]) {
      put(M, new T.CylinderGeometry(.5, .5, .14, 18), 0, y + .07, 0, '#d9d2c4');
      for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; rod(M, [0, y + .15, 0], [.46 * Math.cos(a), y + .15, .46 * Math.sin(a)], .06, '#a79d8c'); }
    }
    grindPivot.add(new T.Mesh(M.build(), grindMat)); }
  inside.add(grindPivot);
  // mixer arm: turns about the bowl. Its mesh is the arm only; the liquid is its own mesh below.
  const armMat = machineMat(), armPivot = new T.Group();
  armPivot.position.set(MX, 1.62, MZ);
  { const M = new Mesher();
    rod(M, [0, 0, 0], [.55, 0, 0], .07, '#d6c8b0');
    rod(M, [.52, 0, -.3], [.52, 0, .3], .08, '#d6c8b0');
    armPivot.add(new T.Mesh(M.build(), armMat)); }
  inside.add(armPivot);
  const liquidMat = new T.MeshLambertMaterial({ color: '#7a4a2a' });
  const liquid = new T.Mesh(new T.CylinderGeometry(.5, .5, .05, 20), liquidMat);
  liquid.position.set(MX, 1.5, MZ);
  inside.add(liquid);
  // belt of the moulds: stripes that run along it, so it looks like it moves
  const beltCanvas = document.createElement('canvas'); beltCanvas.width = 128; beltCanvas.height = 32;
  { const g = beltCanvas.getContext('2d'); g.fillStyle = '#6e5a48'; g.fillRect(0, 0, 128, 32); g.fillStyle = '#b89470'; for (let x = 0; x < 128; x += 32) g.fillRect(x + 4, 0, 20, 32); }
  const beltTex = ctx.canvasTex(beltCanvas);
  beltTex.wrapS = beltTex.wrapT = 1000; // three.js RepeatWrapping (this build does not export the name) beltTex.repeat.set(2, 1);
  const beltMat = new T.MeshLambertMaterial({ map: beltTex, emissive: new T.Color(0, 0, 0) });
  const belt = new T.Mesh(new T.BoxGeometry(2, .08, .7), beltMat);
  belt.position.set(OX, 1.0, OZ);
  inside.add(belt);
  // the chocolates on the tray: one mesh, rebuilt when the tray changes (see refresh)
  const trayMesh = new T.Mesh(new T.BufferGeometry(), ctx.flowerMat);
  inside.add(trayMesh);
  // the big dial on the desk panel: it turns with the cocoa slider
  const dialMat = machineMat(), dialPivot = new T.Group();
  dialPivot.position.set(cx, 1.45, cz - .22);
  { const M = new Mesher();
    put(M, new T.CylinderGeometry(.36, .36, .08, 24), 0, 0, 0, '#cfa25a', [Math.PI / 2, 0, 0]);
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; rod(M, [.3 * Math.cos(a), .3 * Math.sin(a), .05], [.35 * Math.cos(a), .35 * Math.sin(a), .05], .03, '#3b2414'); }
    rod(M, [0, 0, .06], [0, .3, .06], .05, '#b00040');
    dialPivot.add(new T.Mesh(M.build(), dialMat)); }
  inside.add(dialPivot);

  // the steam puffs: they rise from the top of the chimney and go on moving while a batch is made
  const tmpM = new T.Matrix4(), tmpV = new T.Vector3(), tmpQ = new T.Quaternion(), tmpS = new T.Vector3(), ID_Q = new T.Quaternion();
  const CHIMNEY = [cx + 2.2, 17.6, cz - 2.2];

  // ---- is the mill on screen? A cheap check: the camera is near it and looks towards it. Used to skip turning the sails when nobody sees them.
  const camDir = new T.Vector3(), toMill = new T.Vector3(), camAt = new T.Vector3(cx, 12, cz);
  const onScreen = camera => {
    camera.getWorldPosition(toMill).sub(camAt);
    if (toMill.length() > 80) return false;
    camera.getWorldDirection(camDir);
    return camDir.dot(toMill.negate().normalize()) > .2; // looking towards it, not away
  };

  // ---- the tray's chocolates, and the colour of the mixer
  const trayRow = () => [{ x0: cx - 1.8, x1: cx - .6, z0: cz - 4.0, z1: cz - 3.2, y: 1.02 }];
  const paintMixer = () => {
    const S = st();
    liquidMat.color.set(colourOf(S.cocoa, S.batch));
  };
  const refreshTray = () => {
    const S = st();
    trayMesh.geometry.dispose();
    trayMesh.geometry = S.tray ? lyingFlowers(Array.from({ length: S.tray.n }, () => ({ id: S.tray.id })), trayRow()) : new T.BufferGeometry();
  };

  // ---- the targets: the desk (Make) and the tray (Take) when there are chocolates
  const deskT = {
    at: [cx, 1.1, cz + .7], r: 2.6,
    get label() { return st().batch ? 'Making' : 'Make'; },
    title: 'Chocolate maker',
    get sub() {
      const S = st();
      if (S.batch) return `${F.STEPS[F.stepIndex(S.batch.t)]}: ${secs(S.batch.t)} to go`;
      if (S.tray) return 'Take the chocolates off the tray first';
      return `${F.mixText(S.cocoa)}. Makes ${F.BATCH} chocolates`;
    },
    act: () => ctx.ui.open('choco')
  };
  const takeT = {
    at: [cx - 1.2, 1.2, cz - 3.6], r: 2.4, label: 'Take',
    get title() { const S = st(); return S.tray ? `${S.tray.n} ${F.trayName(S.tray)}` : 'Tray'; },
    sub: 'Put them in a bouquet at the workbench',
    act: () => actions.take()
  };
  const live = [];

  // ---- the page
  const PCT = Math.round((D.BUNDLE.bonus - 1) * 100);
  let lastH = null;
  const shapesHtml = (S, h) => F.SHAPES.map(s => {
    const on = s === S.shape;
    return `<button class="cho-shape${on ? ' on' : ''}" data-a="choco.shape:${s}" aria-pressed="${on}" aria-label="${SHAPE_NAME[s]}">${h.icon(F.chocoId(S.cocoa, s))}<b>${SHAPE_NAME[s]}</b></button>`;
  }).join('');
  const zone = (p, text) => `<span style="left:calc(17px + (100% - 34px) * ${p})">${text}</span>`;
  function pageHtml(h) {
    lastH = h;
    const S = st(), farm = farmOf(), bad = F.problem(S, farm), k = F.kindFor(S.cocoa);
    const busy = !!S.batch;
    const makeText = busy ? 'Making…' : S.tray ? 'Take the tray first' : `Make ${F.BATCH} chocolates`;
    const progress = busy ? `<div class="cho-busy"><b>Making ${h.esc(D.TREATS[S.batch.id].many)}</b>
        <div class="cho-bar"><i data-cho="bar" style="width:${Math.round(F.stepAt(S.batch.t).done * 100)}%"></i></div>
        <p><span data-cho="step">${F.STEPS[F.stepIndex(S.batch.t)]}</span> · <span data-cho="secs">${secs(S.batch.t)}</span> to go. Next batch when the tray is empty.</p></div>` : '';
    const tray = S.tray ? `<section class="box"><h3>On the tray</h3>
        <div class="cho-tray">${Array.from({ length: S.tray.n }, () => h.icon(S.tray.id)).join('')}</div>
        <p>${S.tray.n} ${h.esc(F.trayName(S.tray))} ready. Take them for a bouquet, or send them to the workbench.</p>
        <div class="acts">${h.btn('choco.take', 'Take them', 'main')}${h.btn('choco.table', 'Send to the workbench', 'line')}</div></section>` : '';
    return `<div class="cho">
      <p class="cho-bundle"><span class="cho-pair">${h.icon(F.chocoId(S.cocoa, S.shape))}${h.icon('rose')}</span><span>Put ${D.BUNDLE.treats} chocolates and ${D.BUNDLE.flowers} flowers in one bouquet and it sells for ${PCT} % more.</span></p>
      <div class="cho-grid">
        <section class="box">
          <div class="cho-disc" data-cho="disc" style="background:${discBg(S.cocoa)}"></div>
          <div class="cho-name" data-cho="name">${D.CHOCO[k].name}</div>
          <p class="cho-pct" data-cho="pct">${F.mixText(S.cocoa)}</p>
          <div class="cho-track">
            <input class="cho-range" type="range" min="0" max="100" step="${F.STEP}" value="${S.cocoa}" data-cho="range" aria-label="Cocoa in percent" aria-valuetext="${F.mixText(S.cocoa)}">
            <i class="cho-tick" style="left:calc(17px + (100% - 34px) * .3)"></i>
            <i class="cho-tick" style="left:calc(17px + (100% - 34px) * .6)"></i>
            <div class="cho-zones">${zone('.15', 'White')}${zone('.45', 'Milk')}${zone('.8', 'Dark')}</div>
          </div>
          ${progress}
        </section>
        <div>
          <section class="box"><h3>Shape</h3><div class="cho-shapes" data-cho="shapes">${shapesHtml(S, h)}</div></section>
          <section class="box"><h3>What it needs</h3><div data-cho="needs">${needsHtml(S, farm)}</div>
            <div class="acts">${h.btn('choco.make', makeText, 'main', !!bad)}</div></section>
        </div>
      </div>
      ${tray}
    </div>`;
  }

  // The slider: moving it changes only the picture, the words and the needs, not the whole page. It's saved when the game saves.
  document.addEventListener('input', e => {
    if (e.target?.dataset?.cho !== 'range') return;
    const S = st(), farm = farmOf();
    S.cocoa = F.cocoaOf(+e.target.value);
    const k = F.kindFor(S.cocoa), box = e.target.closest('.cho');
    if (!box) return;
    box.querySelector('[data-cho="disc"]').style.background = discBg(S.cocoa);
    box.querySelector('[data-cho="name"]').textContent = D.CHOCO[k].name;
    box.querySelector('[data-cho="pct"]').textContent = F.mixText(S.cocoa);
    e.target.setAttribute('aria-valuetext', F.mixText(S.cocoa));
    box.querySelector('[data-cho="needs"]').innerHTML = needsHtml(S, farm);
    if (lastH) box.querySelector('[data-cho="shapes"]').innerHTML = shapesHtml(S, lastH);
    const b = box.querySelector('[data-a="choco.make"]');
    if (b) b.disabled = !!F.problem(S, farm);
    paintMixer();
  });

  const pages = { choco: (arg, h) => ['Chocolate maker', pageHtml(h)] };

  const actions = {
    shape(s) {
      if (!F.SHAPES.includes(s)) return;
      st().shape = s; ctx.play('place'); ctx.changed();
    },
    make() {
      const S = st(), r = F.startBatch(S, farmOf());
      if (!r.ok) return ctx.no(r.why);
      ctx.play('place'); ctx.ui.toast(`Making ${F.BATCH} ${D.TREATS[r.batch.id].many}`);
      paintMixer(); ctx.changed();
    },
    take() {
      const S = st(), s = ctx.S;
      if (!S.tray) return ctx.no('The tray is empty');
      if (s.hand.length >= D.HAND_MAX) return ctx.no('Your hand is full');
      const r = F.trayToHand(S, s.hand, D.HAND_MAX);
      s.hand = r.into;
      ctx.play('pick');
      ctx.life.burst(cx - 1.2, 1.3, cz - 3.6, ['#8b5a2b', '#c98a55', '#ffffff'], 16, .5);
      if (r.first) ctx.ui.banner('Bundle', `Put ${D.BUNDLE.treats} chocolates and ${D.BUNDLE.flowers} flowers in one bouquet and it sells for ${PCT} % more`);
      if (S.tray && s.hand.length >= D.HAND_MAX) ctx.ui.toast(`Your hand is full. ${S.tray.n} ${S.tray.n === 1 ? 'is' : 'are'} still on the tray`);
      ctx.changed();
    },
    table() {
      const S = st(), s = ctx.S;
      if (!S.tray) return ctx.no('The tray is empty');
      const r = F.trayToTable(S, s.table, D.TABLE_MAX);
      if (!r.took) return ctx.no('The table is full');
      s.table = r.into;
      ctx.play('place');
      if (r.first) ctx.ui.banner('Bundle', `Put ${D.BUNDLE.treats} chocolates and ${D.BUNDLE.flowers} flowers in one bouquet and it sells for ${PCT} % more`);
      ctx.changed();
    }
  };

  // ---- the ticking: a few times a second the open page's bar and clock change in place
  let pageIn = 0, steamT = 0;
  const finish = () => {
    const S = st();
    ctx.life.burst(cx - 1.2, 1.3, cz - 3.6, ['#8b5a2b', '#c98a55', '#ffffff', '#ffd34d'], 34, .7);
    ctx.play('bell'); ctx.ui.toast(`${F.BATCH} ${D.TREATS[S.tray.id].many} are ready on the tray`);
    paintMixer(); ctx.changed();
  };
  // A little glow for the machine that is working now: it goes on and off with the beat of its step.
  const glow = (mat, on) => { mat.emissive.setRGB(on * .55, on * .24, 0); };

  return {
    update(dt, t, playing) {
      const S = st(), P = ctx.P;
      // the inside is only drawn close by
      inside.visible = Math.hypot(P.x - cx, P.z - cz) < 20;
      // the windows and the inside glow warm at night
      const night = sky.night;
      winMat.color.copy(WIN_DAY).lerp(WIN_NIGHT, night);
      insideMat.emissive.copy(EMIT_DAY).lerp(EMIT_NIGHT, night);
      // the dial shows the cocoa, and the sails turn when the mill is on screen
      dialPivot.rotation.z = (S.cocoa / 100 - .5) * 4.4;
      if (onScreen(ctx.camera)) rotor.rotation.z -= dt * TAU / 20; // one turn in 20 s
      // a batch: the machines move and glow one after the other
      if (playing && S.batch) {
        if (F.tick(S, dt)) { finish(); return; }
        if ((pageIn -= dt) <= 0) {
          pageIn = .25;
          const el = document.querySelector('[data-cho="bar"]');
          if (el) {
            const p = F.stepAt(S.batch.t);
            el.style.width = `${Math.round(p.done * 100)}%`;
            document.querySelector('[data-cho="step"]').textContent = p.name;
            document.querySelector('[data-cho="secs"]').textContent = secs(S.batch.t);
          }
        }
      }
      const k = S.batch ? F.stepIndex(S.batch.t) : -1, pulse = .5 + .5 * Math.sin(t * 7);
      glow(roastMat, k === 0 ? pulse : 0);
      glow(grindMat, k === 1 ? pulse : 0);
      glow(armMat, k === 2 ? pulse : 0);
      glow(beltMat, k === 3 ? pulse : 0);
      if (k === 0) roastPivot.rotation.x += dt * 3;
      if (k === 1) grindPivot.rotation.y += dt * 4;
      if (k === 2) armPivot.rotation.y += dt * 5;
      if (k === 3) beltTex.offset.x = (beltTex.offset.x + dt * .35) % 1;
      // the steam from the chimney while a batch is made
      steam.count = S.batch ? 8 : 0;
      if (steam.count) {
        steamT += dt;
        for (let i = 0; i < 8; i++) {
          const u = (steamT * .45 + i / 8) % 1;
          tmpV.set(CHIMNEY[0] + Math.sin(steamT * .7 + i) * .25 * u, CHIMNEY[1] + u * 3.2, CHIMNEY[2]);
          tmpS.setScalar(.35 + u * .9);
          tmpM.compose(tmpV, tmpQ.copy(ID_Q), tmpS);
          steam.setMatrixAt(i, tmpM);
        }
        steam.instanceMatrix.needsUpdate = true;
      }
    },
    refresh() {
      refreshTray();
      paintMixer();
    },
    targets() {
      live.length = 0; live.push(deskT);
      if (st().tray) live.push(takeT);
      return live;
    },
    goal() { return null; },
    pages,
    actions
  };
}
