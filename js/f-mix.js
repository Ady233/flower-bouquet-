// Flora's greenhouse: a big glass house behind the fence on the left of the garden. Flora, a botanist, mixes two flowers into one.
// You give her two flowers, she plants the new one in a free bed. The rules are in f-mix-data.js. See FEATURES.md for what a feature can do.
import { Mesher, inPieces } from './mesher.js';
import { GEO_FAR } from './flowers3d.js';
import * as D from './data.js';
import { sky } from './sky.js';
import * as F from './f-mix-data.js';

export const css = `
.mx { display: flex; flex-direction: column; gap: 8px; width: 100%; max-width: 760px; margin: 0 auto; text-align: left; }
.mx button { min-height: 44px; }
.mx-top { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) 150px; gap: 10px; align-items: center; }
.mx-slots { display: grid; gap: 6px; min-width: 0; }
.mx-slot { display: flex; align-items: center; gap: 8px; min-height: 52px; padding: 4px 8px; border-radius: 14px; border: 2px dashed #e8638f; background: #fff; font: inherit; color: inherit; text-align: left; }
.mx-slot.on { border-style: solid; }
.mx-slot:disabled { opacity: 1; cursor: default; }
.mx-pic { width: 40px; height: 40px; flex: none; display: grid; place-items: center; }
.mx-pic img { width: 40px; height: 40px; }
.mx-q { font-weight: 700; font-size: 22px; color: #c2255c; }
.mx-words { display: grid; min-width: 0; }
.mx-words small { font-size: 12px; opacity: .8; }
.mx-words b { font-size: 15px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.mx-result { text-align: center; min-width: 0; }
.mx-big { width: 120px; height: 120px; margin: 0 auto; display: grid; place-items: center; border-radius: 50%; background: #fff; }
.mx-big img { width: 110px; height: 110px; }
.mx-big .mx-q { font-size: 56px; }
.mx-result small { font-size: 13px; display: block; }
.mx-sell { font-size: 16px; font-weight: 700; color: #2f7a43; margin-top: 2px; }
.mx-go { display: grid; gap: 6px; }
.mx-help { margin: 0; font-size: 15px; }
.mx-say { margin: 0; font-size: 17px; font-style: italic; color: #2f7a43; }
.mx-list { display: flex; flex-wrap: wrap; align-content: flex-start; gap: 6px; overflow-y: auto; max-height: 150px; min-height: 76px; padding: 4px; }
.mx-kind { width: 80px; min-height: 76px; display: grid; justify-items: center; align-content: center; gap: 2px; padding: 4px; border-radius: 14px; border: 2px solid #f3c8d8; background: #fff; font: inherit; color: inherit; }
.mx-kind.on { border-color: #e8638f; background: #ffe3ee; }
.mx-kind img { width: 44px; height: 44px; }
.mx-kind b { font-size: 12px; font-weight: 600; line-height: 1.1; text-align: center; }
.mx-kind i { font-style: normal; font-size: 12px; opacity: .8; }
.mx-panel { margin: 0; }
.mx-row { display: grid; grid-template-columns: 150px 1fr; gap: 12px; align-items: center; }
.mx-warn { color: #b00040; font-weight: 700; margin: 0; }
.mx-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(124px, 1fr)); gap: 8px; max-height: 60vh; overflow-y: auto; padding: 4px; }
.mx-card { display: grid; justify-items: center; gap: 2px; padding: 6px; border-radius: 14px; border: 2px solid #f3c8d8; background: #fff; font: inherit; color: inherit; }
.mx-card .mx-ic img { width: 48px; height: 48px; }
.mx-card b { font-size: 14px; text-align: center; line-height: 1.1; }
.mx-card small { font-size: 12px; opacity: .8; text-align: center; }
.mx-label { display: grid; gap: 4px; font-size: 15px; }
.mx-label input { width: 100%; box-sizing: border-box; font-size: 16px; min-height: 44px; padding: 8px 10px; border-radius: 12px; border: 2px solid #e8638f; font-family: inherit; }
@media (orientation: portrait) {
  .mx-top { grid-template-columns: 1fr 1fr; }
  .mx-go { grid-column: 1 / -1; grid-template-columns: 1fr 1fr 1fr; }
  .mx-row { grid-template-columns: 1fr; }
  .mx-row > .box { width: 100%; box-sizing: border-box; }
  .mx-list { max-height: none; }
  .mx-grid { max-height: none; }
}`;

// ---- the place. The house is the one in data.js (GREENHOUSE); x is across the garden, z runs along it.
const B = D.GREENHOUSE, WEST = B.x0, EAST = B.x1, NORTH = B.z0, SOUTH = B.z1, [DOOR0, DOOR1] = B.door;
const CX = (WEST + EAST) / 2, CZ = (NORTH + SOUTH) / 2;    // the middle of the house
const EAVE = 3.6, RIDGE = 6.2, LOW = .6, DOOR_TOP = 2.9;    // wall height, ridge height, brick wall, top of the doors
const roofAt = x => RIDGE - (RIDGE - EAVE) * Math.abs(x - CX) / ((EAST - WEST) / 2); // how high the glass roof is above x
const BED_R = .85, BED_TOP = .5, FLOWER_H = .95;           // a bed is this big; a grown flower is this tall, metres
// The six beds, three on each side of the aisle. dir is the way a bed faces the aisle: +1 is +z, -1 is -z.
const BED = [
  { x: -32.8, z: -30.8, dir: 1 }, { x: -36.2, z: -30.8, dir: 1 }, { x: -39.6, z: -30.8, dir: 1 },
  { x: -32.8, z: -21.2, dir: -1 }, { x: -36.2, z: -21.2, dir: -1 }, { x: -39.6, z: -21.2, dir: -1 }];
const AISLE = [CZ - 1.2, CZ + 1.2];                          // the free way from the door to Flora
const FLORA = { x: -41.5, z: CZ };                           // Flora stands here, facing the door
const FLORA_TABLE = [-40.9, -39.3, -27.4, -24.6];           // her work table: x0, x1, z0, z1
const TABLES = [[-40.2, -32.6, -33.55, -32.65], [-40.2, -32.6, -19.75, -18.85]]; // the long planting tables, north and south
const POOL = [-42.6, -21.6, 1.2];                           // the little round pool: x, z, radius
const SPROUT = [.3, .55, .8], BLOOM = [.45, .62, .8, 1];    // sizes of the growing steps
const WHITE = '#f7fbf9', GLASS = '#cfeef0', BRICK = '#b9785a', WOOD = '#c99561', CLAY = '#c8643c', GREEN = '#5fae4c';
const STONE = ['#ece4d6', '#e2d8c8', '#f3ede3'];

export function make(ctx) {
  const T = ctx.T, root = new T.Group();
  root.name = 'mix-greenhouse';
  ctx.scene.add(root);
  const st = () => ctx.S.extra.mix;                 // read fresh: a backup can replace the save
  const mat = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  let lightMat = null;                              // the string lights, brighter at night
  const M = new Mesher();                           // every solid part that does not move goes in this one mesh: one draw call
  const UP = new T.Vector3(0, 1, 0);

  // ---- small shapes, all added to M
  const unit = new T.BoxGeometry(1, 1, 1);
  // A beam from a to b, for posts, beams and rafters.
  const bar = (a, b, thick, color) => {
    const d = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), len = d.length();
    const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(1, 0, 0), d.clone().normalize());
    M.add(unit, new T.Matrix4().compose(new T.Vector3((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), q, new T.Vector3(len, thick, thick)), color);
  };
  // A flat shape from its corners: a triangle, or a four-cornered panel (two triangles). Used for glass and the roof.
  const flat = (pts, color, into = M) => {
    const tris = pts.length === 3 ? [[0, 1, 2]] : [[0, 1, 2], [0, 2, 3]], pos = [], uv = [];
    const a = new T.Vector3(...pts[0]), n1 = new T.Vector3(...pts[1]).sub(a).normalize(), n2 = new T.Vector3(...pts[pts.length - 1]).sub(a).normalize();
    for (const t of tris) for (const k of t) {  // uv: the texture repeats every 2.4 m along the panel
      const p = pts[k], d = new T.Vector3(p[0] - a.x, p[1] - a.y, p[2] - a.z);
      pos.push(...p); uv.push(d.dot(n1) / 2.4, d.dot(n2) / 2.4);
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3));
    g.setAttribute('uv', new T.BufferAttribute(new Float32Array(uv), 2));
    g.computeVertexNormals();
    into.add(g, undefined, color);
  };
  // How much to scale a flower so it is h metres tall (its longest side), from the shared far shapes.
  const fitSize = new Map();
  const scaleFor = (id, h) => {
    let k = fitSize.get(id);
    if (k === undefined) { const g = GEO_FAR[id]; g.computeBoundingBox(); const b = g.boundingBox; k = 1 / Math.max(1e-3, b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z); fitSize.set(id, k); }
    return k * h;
  };
  const potAt = (x, z, r, h, y = 0) => {              // a clay pot with dark soil in it
    M.at(new T.CylinderGeometry(r, r * .78, h, 10), x, y + h / 2, z, CLAY);
    M.at(new T.CylinderGeometry(r + .04, r + .04, .05, 10), x, y + h - .02, z, '#b0522d');
    M.at(new T.CylinderGeometry(r - .03, r - .03, .03, 10), x, y + h - .01, z, '#4a3326');
  };
  const blade = new T.ConeGeometry(1, 1, 4, 1);       // a leaf: a thin cone, turned along a direction
  const leaf = (x, y, z, dir, len, wid, color) => {
    const d = dir.clone().normalize(), q = new T.Quaternion().setFromUnitVectors(UP, d);
    M.add(blade, new T.Matrix4().compose(new T.Vector3(x, y, z).addScaledVector(d, len / 2), q, new T.Vector3(wid, len, wid)), color);
  };
  const palm = (x, z, h, seed) => {                   // a palm in a pot: a trunk and a ring of long leaves
    potAt(x, z, .42, .5);
    M.at(new T.CylinderGeometry(.05, .08, h, 6), x, .5 + h / 2, z, '#9b6b3f');
    for (let k = 0; k < 7; k++) {
      const a = seed + k * 2 * Math.PI / 7;
      leaf(x, .5 + h, z, new T.Vector3(Math.cos(a), k % 2 ? -.35 : -.6, Math.sin(a)), 1.3, .15, k % 2 ? '#3f9a45' : '#57ad4a');
    }
  };
  const banana = (x, z, seed) => {                    // a banana plant in a pot: a short stem and broad leaves
    potAt(x, z, .42, .5);
    M.at(new T.CylinderGeometry(.06, .06, .7, 6), x, .85, z, '#6fa34a');
    for (let k = 0; k < 5; k++) {
      const a = seed + k * 1.26;
      leaf(x, 1.1, z, new T.Vector3(Math.cos(a) * .7, .55, Math.sin(a) * .7), 1.1, .26, k % 2 ? '#4fa84a' : '#66bb55');
    }
  };
  const leafBall = new T.SphereGeometry(.08, 5, 4), stemLeaf = new T.SphereGeometry(.07, 5, 3);
  const climber = (x, z) => {                         // a post with a climbing plant wound round it, with flowers
    M.box(x, 0, z, .07, 2.7, .07, WOOD);
    for (let k = 0; k < 16; k++) {
      const a = k * 1.3, y = .3 + k * .15;
      M.at(leafBall, x + Math.cos(a) * .1, y, z + Math.sin(a) * .1, GREENS[k % 5], 0, new T.Vector3(1.3, .7, 1.3));
      if (k % 3 === 1) M.at(blossom, x + Math.cos(a + .6) * .14, y + .04, z + Math.sin(a + .6) * .14, SPOT[k % 3]);
    }
    ctx.circles.push([x, z, .2]);
  };
  const blossom = new T.SphereGeometry(.05, 4, 3);
  const bowl = new T.SphereGeometry(.36, 10, 5, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2); // the lower half of a ball: an open bowl
  const hang = (x, z) => {                            // a woven bowl on three strings, with leaves over the edge and a few flowers
    const y = 2.95, top = roofAt(x) - .15;
    M.at(bowl, x, y, z, '#a86f3f');
    for (const yy of [y - .1, y - .17]) M.at(new T.CylinderGeometry(.352, .352, .025, 12, 1, true), x, yy, z, '#7a4a28'); // woven bands
    M.at(new T.CylinderGeometry(.35, .35, .03, 12), x, y, z, '#7a4a28');                 // the rim
    M.at(new T.CylinderGeometry(.3, .3, .03, 10), x, y - .2, z, '#33241a');              // dark soil
    for (let k = 0; k < 3; k++) { const a = k * 2.09; bar([x + Math.cos(a) * .34, y, z + Math.sin(a) * .34], [x, top, z], .012, '#cdb48a'); }
    for (let k = 0; k < 10; k++) { const a = k * .63; leaf(x + Math.cos(a) * .34, y - .05, z + Math.sin(a) * .34, new T.Vector3(Math.cos(a) * .9, -.9, Math.sin(a) * .9), .5, .06, GREENS[k % 5]); }
    for (let k = 0; k < 4; k++) { const a = k * 1.57 + .3; M.at(blossom, x + Math.cos(a) * .3, y + .04, z + Math.sin(a) * .3, SPOT[k % 3]); }
  };
  const table = ([x0, x1, z0, z1]) => {               // a table: a top and four legs
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0; // box() takes the middle
    M.box(cx, .82, cz, w + .1, .08, d + .1, WOOD).box(cx, .7, cz, w - .12, .12, d - .12, '#b9854f'); // the top, and a frame under it
    for (const x of [x0 + .07, x1 - .07]) for (const z of [z0 + .07, z1 - .07]) M.box(x, 0, z, .1, .82, .1, WOOD);
  };
  const GREENS = ['#3f9a45', '#57ad4a', '#7fc35a', '#2f7d3a', '#a6d36b'];  // five greens, used everywhere
  const SPOT = ['#ff8dbb', '#ffd34d', '#ffffff'];                         // pink, yellow and white flowers
  const seedlings = ([x0, x1, z0, z1], y) => {        // a tray of seedlings on a table top, in different greens and sizes
    const z = (z0 + z1) / 2;
    M.box((x0 + x1) / 2, y, z, x1 - x0 - .2, .06, .6, '#a9774b');
    M.box((x0 + x1) / 2, y + .06, z, x1 - x0 - .28, .02, .52, '#33241a');
    let k = 0;
    for (let x = x0 + .3; x < x1 - .25; x += .27, k++) {
      const h = .14 + (k * 37 % 7) * .025, zz = z - .27 + ((k * 13) % 5) * .1;
      M.box(x, y + .08, zz, .025, h, .025, '#5a9e43');
      M.at(stemLeaf, x - .04, y + .08 + h, zz, GREENS[k % 5], 0, new T.Vector3(1.5 + (k % 3) * .2, .6, .9));
      if (k % 4 === 3) M.at(stemLeaf, x + .05, y + .1 + h * .6, zz, GREENS[(k + 2) % 5], 0, new T.Vector3(1.2, .5, 1));
      if (k % 6 === 5) M.at(blossom, x, y + .1 + h + .06, zz, SPOT[k % 3]);
    }
  };
  const fern = (x, z, y = 0, seed = 0) => {           // a fern in a pot: many arching fronds
    potAt(x, z, .2, .25, y);
    for (let k = 0; k < 10; k++) {
      const a = seed + k * .63;
      leaf(x, y + .25, z, new T.Vector3(Math.cos(a) * .8, .35 + (k % 3) * .15, Math.sin(a) * .8), .45 + (k % 4) * .08, .06, GREENS[(k + seed) % 5]);
    }
  };
  const monstera = (x, z, seed = 0) => {              // a big-leaved plant in a pot
    potAt(x, z, .3, .38);
    for (let k = 0; k < 6; k++) { const a = seed + k * 1.05; leaf(x, .38, z, new T.Vector3(Math.cos(a) * .5, .75, Math.sin(a) * .5), .55, .22, k % 2 ? '#2f7d3a' : '#3f9a45'); }
  };
  const orchid = (x, z, y, c) => {                    // an orchid in a small pot: one stem with blossoms
    M.at(new T.CylinderGeometry(.11, .085, .14, 10), x, y + .07, z, '#c8643c');
    M.at(new T.CylinderGeometry(.008, .008, .5, 4), x, y + .4, z, '#7fc35a');
    for (let k = 0; k < 5; k++) { const a = k * 1.26; M.at(blossom, x + Math.cos(a) * .09, y + .62 + (k % 2) * .03, z + Math.sin(a) * .09, k % 2 ? c : SPOT[2]); }
  };
  const vine = (x0, x1, z0, z1, y) => {               // a climbing plant along an eaves beam: leaves, a flower now and then
    const n = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / .35));
    for (let k = 0; k <= n; k++) {
      const t = k / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t;
      M.at(stemLeaf, x, y - (k % 2) * .06, z, GREENS[k % 5], 0, new T.Vector3(1.4, .8, 1.4));
      if (k % 4 === 2) M.at(blossom, x, y - .14, z, SPOT[k % 3]);
    }
  };
  const bigLeaf = new T.SphereGeometry(.14, 6, 4);
  const arch = (z0, z1, x) => {                       // a flower arch over the space behind Flora
    const zc = (z0 + z1) / 2, rz = (z1 - z0) / 2;
    M.box(x, 0, z0, .07, 1.75, .07, WOOD).box(x, 0, z1, .07, 1.75, .07, WOOD);
    for (let i = 0; i <= 10; i++) {
      const a = i / 10 * Math.PI, z = zc - rz * Math.cos(a), y = 1.7 + .95 * Math.sin(a);
      M.at(bigLeaf, x, y, z, GREENS[i % 5], 0, new T.Vector3(.9, .9, .9));
      M.at(bigLeaf, x - .12, y + .08, z, GREENS[(i + 2) % 5], 0, new T.Vector3(.8, .8, .8));
      M.at(blossom, x + .12, y + .1, z + .05, SPOT[i % 3], 0, new T.Vector3(2, 2, 2));
    }
  };

  // ---- the building: the floor, the brick wall, the white frame, the ridge and the rafters (solid, in M)
  M.box(CX, 0, CZ, EAST - WEST, .044, SOUTH - NORTH, '#cfc4b0'); // what you see between the tiles
  for (let i = 0; i < 14; i++) for (let k = 0; k < 16; k++) M.box(WEST + .5 + i, 0, NORTH + .5 + k, .98, .05, .98, STONE[(i * 7 + k * 3) % 3]);
  M.box(CX, 0, NORTH, EAST - WEST, LOW, .3, BRICK).box(CX, 0, SOUTH, EAST - WEST, LOW, .3, BRICK);
  M.box(WEST, 0, CZ, .3, LOW, SOUTH - NORTH, BRICK);
  M.box(EAST, 0, (NORTH + DOOR0) / 2, .3, LOW, DOOR0 - NORTH, BRICK).box(EAST, 0, (DOOR1 + SOUTH) / 2, .3, LOW, SOUTH - DOOR1, BRICK); // the door is a gap
  for (let k = 0; k < 8; k++) { const x = WEST + 2 * k; M.box(x, LOW, NORTH, .14, EAVE - LOW, .14, WHITE).box(x, LOW, SOUTH, .14, EAVE - LOW, .14, WHITE); }
  for (let k = 0; k < 9; k++) {
    const z = NORTH + 2 * k;
    M.box(WEST, LOW, z, .14, EAVE - LOW, .14, WHITE);
    if (z > DOOR0 && z < DOOR1) continue;              // the door is free
    M.box(EAST, LOW, z, .14, EAVE - LOW, .14, WHITE);
    bar([WEST, EAVE, z], [CX, RIDGE, z], .09, WHITE); bar([EAST, EAVE, z], [CX, RIDGE, z], .09, WHITE); // rafters, every 2 m
  }
  bar([WEST, EAVE, NORTH], [EAST, EAVE, NORTH], .12, WHITE); bar([WEST, EAVE, SOUTH], [EAST, EAVE, SOUTH], .12, WHITE);
  bar([WEST, EAVE, NORTH], [WEST, EAVE, SOUTH], .12, WHITE);
  bar([EAST, EAVE, NORTH], [EAST, EAVE, DOOR0], .12, WHITE); bar([EAST, EAVE, DOOR1], [EAST, EAVE, SOUTH], .12, WHITE);
  bar([EAST, DOOR_TOP, DOOR0], [EAST, DOOR_TOP, DOOR1], .14, WHITE);                       // the lintel over the door
  bar([CX, RIDGE - .3, NORTH], [CX, RIDGE - .3, SOUTH], .16, WHITE);                        // the ridge beam: the lanterns hang from it
  bar([CX, RIDGE, NORTH], [CX, RIDGE, SOUTH], .12, WHITE);
  for (const z of [NORTH + .3, CZ, SOUTH - .3]) M.at(new T.SphereGeometry(.12, 8, 6), CX, RIDGE + .1, z, WHITE); // ornaments on the ridge
  M.at(new T.ConeGeometry(.1, .45, 6), CX, RIDGE + .35, CZ, '#c9825a');                        // a copper weathervane
  // The two leaves of the door, open and folded back against the wall inside the house.
  M.box(EAST - .2, 0, DOOR0 - .975, .06, DOOR_TOP, 1.9, '#e9f6fb').box(EAST - .2, 0, DOOR1 + .975, .06, DOOR_TOP, 1.9, '#e9f6fb');
  // The porch outside the door: two posts and a small pointed roof. The sign hangs under it.
  for (const z of [DOOR0 - .8, DOOR1 + .8]) M.box(-27.7, 0, z, .14, EAVE, .14, WHITE);
  const apex = [-29, 4.5, CZ], pb = [[EAST, EAVE, DOOR0 - .8], [-27.6, EAVE, DOOR0 - .8], [-27.6, EAVE, DOOR1 + .8], [EAST, EAVE, DOOR1 + .8]];
  for (let i = 0; i < 4; i++) flat([apex, pb[i], pb[(i + 1) % 4]], '#3f8a4a');
  flat(pb, WHITE);                                    // the ceiling of the porch

  // ---- inside: the planting tables, the palms, the plants, the pool and the pots (all solid, in M)
  TABLES.forEach(t => { table(t); seedlings(t, .9); });
  palm(-42.9, -32.9, 2.9, 0); palm(-31.3, -19.2, 2.9, 3);                   // palms up to 3.5 m in two corners
  banana(-31.3, -32.8, 1); banana(-43.0, -19.4, 2);                         // bananas in the other two
  climber(-43.75, -31.3); climber(-43.75, -28.9);
  arch(-27.6, -24.4, -43.6);                                                 // the flower arch behind Flora
  fern(-37.6, -33.1, 0, 1); fern(-34.0, -33.1, 0, 2); fern(-37.6, -19.3, 0, 3); fern(-34.0, -19.3, 0, 4); // under the tables
  fern(-38.4, -18.4, 0, 5); fern(-32.2, -18.4, 0, 6);
  monstera(-31.9, -23.0, 0); monstera(-31.9, -29.0, 2); monstera(-43.4, -23.3, 4);
  ctx.circles.push([-38.4, -18.4, .25], [-32.2, -18.4, .25], [-31.9, -23.0, .45], [-31.9, -29.0, .45], [-43.4, -23.3, .45]);
  orchid(-39.9, -26.7, .9, SPOT[0]); orchid(-39.8, -24.9, .9, SPOT[1]);       // orchids on Flora's table
  vine(WEST + .3, EAST - .3, NORTH + .25, NORTH + .25, 3.35);                 // climbing plants along the eaves
  vine(WEST + .3, EAST - .3, SOUTH - .25, SOUTH - .25, 3.35);
  vine(WEST + .25, WEST + .25, NORTH + .3, SOUTH - .3, 3.35);
  hang(-37.6, -33.1); hang(-34.0, -33.1); hang(-37.6, -19.3); hang(-34.0, -19.3); // baskets over the tables, not the aisle
  const [PX, PZ, PR] = POOL;
  M.at(new T.CylinderGeometry(PR + .16, PR + .2, .1, 18), PX, .05, PZ, '#ddd3c2');          // the stone rim, a ring round the water
  M.at(new T.CylinderGeometry(PR - .02, PR - .02, .02, 18), PX, .1, PZ, '#7fd3f0');         // the water, just above the rim
  for (const [dx, dz, r] of [[.3, .2, .16], [-.4, -.1, .13], [.1, -.45, .15], [-.2, .45, .12]]) {
    M.at(new T.CylinderGeometry(1, 1, .01, 10), PX + dx, .135, PZ + dz, GREEN, 0, new T.Vector3(r, 1, r));
    M.at(new T.SphereGeometry(.07, 6, 4), PX + dx, .15, PZ + dz, '#ff8dbb');
  }
  ctx.circles.push([PX, PZ, PR + .15]);
  ['tulip', 'rose', 'iris', 'poppy', 'daisy', 'crocus', 'lily', 'sunflower'].forEach((id, k) => {   // small flowers round the rim
    const a = k * .785 + .2, sc = scaleFor(id, .34), r = PR + .28;
    M.add(GEO_FAR[id], new T.Matrix4().compose(new T.Vector3(PX + Math.cos(a) * r, .1, PZ + Math.sin(a) * r), new T.Quaternion(), new T.Vector3(sc, sc, sc)));
  });
  M.at(new T.CylinderGeometry(.13, .11, .2, 10), -35.6, .1, -18.45, '#7cc7e8');              // a watering can by the south wall
  bar([-35.47, .2, -18.45], [-35.25, .32, -18.45], .04, '#7cc7e8');
  // The beds: round planters with leafy rims. The flowers themselves are drawn apart, below.
  const bedPot = new T.CylinderGeometry(BED_R, BED_R - .08, .5, 14), bedRim = new T.CylinderGeometry(BED_R + .04, BED_R + .04, .06, 14), bedSoil = new T.CylinderGeometry(BED_R - .05, BED_R - .05, .03, 14);
  const pebble = new T.SphereGeometry(.05, 5, 3);
  for (const b of BED) {
    M.at(bedPot, b.x, .25, b.z, CLAY); M.at(bedRim, b.x, .47, b.z, '#b0522d'); M.at(bedSoil, b.x, .5, b.z, '#33241a');
    for (let k = 0; k < 5; k++) {                     // low leaves round the rim, the middle stays clear for the flower
      const a = k * 1.26 + (b.dir > 0 ? .3 : 0);
      leaf(b.x + Math.cos(a) * .62, .5, b.z + Math.sin(a) * .62, new T.Vector3(Math.cos(a) * .6, .55, Math.sin(a) * .6), .42, .09, GREENS[(k + 1) % 5]);
    }
    for (let k = 0; k < 6; k++) { const a = k * 1.05 + .5; M.at(pebble, b.x + Math.cos(a) * .8, .56, b.z + Math.sin(a) * .8, k % 2 ? '#a9a39a' : '#8c8780', 0, new T.Vector3(1.2, .7, 1.2)); }
    ctx.circles.push([b.x, b.z, BED_R]);
  }
  // Flora's table: her clipboard, a small pot of seedlings, and her name on the front.
  table(FLORA_TABLE); potAt(-40.3, -25.5, .14, .2, .9);
  { const [x0, x1, z0, z1] = FLORA_TABLE, zc = (z0 + z1) / 2; M.box(x1 - .03, .12, zc, .05, .7, z1 - z0 - .1, '#d9a86a'); // closed at the front and at both sides, with boards
    for (let z = z0 + .35; z < z1 - .2; z += .35) M.box(x1, .12, z, .012, .7, .02, '#b9854f'); for (const z of [z0 + .05, z1 - .05]) M.box((x0 + x1) / 2, .12, z, x1 - x0 - .1, .7, .05, '#cf9d60'); }
  M.box(-40.4, .9, -26.7, .3, .02, .22, '#ffffff');
  ctx.colliders.push({ x0: FLORA_TABLE[0], x1: FLORA_TABLE[1], z0: FLORA_TABLE[2], z1: FLORA_TABLE[3], y0: 0, y1: .9 });
  ctx.circles.push([FLORA.x, FLORA.z, .35]);
  for (const t of TABLES) ctx.colliders.push({ x0: t[0], x1: t[1], z0: t[2], z1: t[3], y0: 0, y1: .9 });
  // Glazing bars: one halfway between the posts, and one at 1.9 m, so the panes show. The roof gets the same.
  for (let k = 0; k < 7; k++) { const x = WEST + 1 + 2 * k; M.box(x, LOW, NORTH, .05, EAVE - LOW, .05, WHITE).box(x, LOW, SOUTH, .05, EAVE - LOW, .05, WHITE); }
  for (let k = 0; k < 8; k++) { const z = NORTH + 1 + 2 * k; M.box(WEST, LOW, z, .05, EAVE - LOW, .05, WHITE); if (z < DOOR0 || z > DOOR1) M.box(EAST, LOW, z, .05, EAVE - LOW, .05, WHITE); bar([WEST, EAVE, z], [CX, RIDGE, z], .05, WHITE); bar([EAST, EAVE, z], [CX, RIDGE, z], .05, WHITE); }
  bar([WEST, 1.9, NORTH], [EAST, 1.9, NORTH], .05, WHITE); bar([WEST, 1.9, SOUTH], [EAST, 1.9, SOUTH], .05, WHITE); bar([WEST, 1.9, NORTH], [WEST, 1.9, SOUTH], .05, WHITE);
  bar([EAST, 1.9, NORTH], [EAST, 1.9, DOOR0], .05, WHITE); bar([EAST, 1.9, DOOR1], [EAST, 1.9, SOUTH], .05, WHITE);
  for (const x of [CX - 3.5, CX + 3.5]) bar([x, roofAt(x), NORTH], [x, roofAt(x), SOUTH], .05, WHITE); // purlins on the roof
  // String lights along the ridge and the eaves: small warm balls. Dim by day, they shine at night. One mesh.
  const LIGHT = new Mesher(), bulb = new T.SphereGeometry(.05, 4, 3);
  for (let z = NORTH + .5; z < SOUTH; z += .6) LIGHT.at(bulb, CX, RIDGE - .42, z, '#ffd98a');
  for (let x = WEST + .3; x < EAST - .2; x += .6) { LIGHT.at(bulb, x, EAVE - .18, NORTH + .2, '#ffd98a'); LIGHT.at(bulb, x, EAVE - .18, SOUTH - .2, '#ffd98a'); }
  for (let z = NORTH + .3; z < SOUTH - .2; z += .6) { LIGHT.at(bulb, WEST + .2, EAVE - .18, z, '#ffd98a'); if (z < DOOR0 - .1 || z > DOOR1 + .1) LIGHT.at(bulb, EAST - .2, EAVE - .18, z, '#ffd98a'); }
  // Soft pools of warm light on the floor: a disc that is warm in the middle and black at its edge. Added to the
  // picture (additive), so it only brightens. It shares the light mesh, so it costs no extra draw call.
  const pool = new T.BufferGeometry(), NP = 20, pp = [0, 0, 0], pc = [.6, .38, .14];
  for (let i = 0; i < NP; i++) { const a = i / NP * Math.PI * 2; pp.push(Math.cos(a), Math.sin(a), 0); pc.push(0, 0, 0); }
  const pi = []; for (let i = 0; i < NP; i++) pi.push(0, 1 + i, 1 + (i + 1) % NP);
  pool.setAttribute('position', new T.BufferAttribute(new Float32Array(pp), 3));
  pool.setAttribute('color', new T.BufferAttribute(new Float32Array(pc), 3));
  pool.setIndex(pi); pool.computeVertexNormals();
  const lie = new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), -Math.PI / 2);   // flat on the floor
  for (const [x, z, r] of [[-33.2, CZ, 3.4], [-37.6, CZ, 3.4], [-43.0, -28, 2.6]]) LIGHT.add(pool, new T.Matrix4().compose(new T.Vector3(x, .07, z), lie, new T.Vector3(r, r, 1)));
  lightMat = new T.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: T.AdditiveBlending, depthWrite: false });
  root.add(new T.Mesh(LIGHT.build(), lightMat));
  const solid = inPieces(M.build(), mat, 7);
  root.add(solid);

  // ---- the glass: one transparent mesh for the walls and the roof. The door is open, so there is no glass in it.
  // The glass has a pale tint and a few soft white streaks, so it reads as glass from outside.
  const sc = document.createElement('canvas'); sc.width = sc.height = 256; const g3 = sc.getContext('2d');
  g3.fillStyle = 'rgba(200,240,240,.35)'; g3.fillRect(0, 0, 256, 256); // a faint tint on every pane
  g3.strokeStyle = 'rgba(255,255,255,1)'; g3.lineWidth = 15; g3.lineCap = 'round';
  for (const [x0, y0, x1, y1] of [[-40, 170, 120, 330], [60, 40, 200, 220], [150, -20, 290, 120], [-30, 60, 60, 120], [-20, 250, 60, 180], [170, 260, 230, 200]]) { g3.beginPath(); g3.moveTo(x0, y0); g3.lineTo(x1, y1); g3.stroke(); }
  const glassTex = ctx.canvasTex(sc); glassTex.wrapS = glassTex.wrapT = T.RepeatWrapping;
  const G = new Mesher(), glassMat = new T.MeshBasicMaterial({ vertexColors: true, map: glassTex, transparent: true, opacity: .3, depthWrite: false, side: T.DoubleSide });
  flat([[WEST, LOW, NORTH], [EAST, LOW, NORTH], [EAST, EAVE, NORTH], [WEST, EAVE, NORTH]], GLASS, G);
  flat([[WEST, LOW, SOUTH], [EAST, LOW, SOUTH], [EAST, EAVE, SOUTH], [WEST, EAVE, SOUTH]], GLASS, G);
  flat([[WEST, LOW, NORTH], [WEST, LOW, SOUTH], [WEST, EAVE, SOUTH], [WEST, EAVE, NORTH]], GLASS, G);
  flat([[EAST, LOW, NORTH], [EAST, LOW, DOOR0], [EAST, EAVE, DOOR0], [EAST, EAVE, NORTH]], GLASS, G);
  flat([[EAST, LOW, DOOR1], [EAST, LOW, SOUTH], [EAST, EAVE, SOUTH], [EAST, EAVE, DOOR1]], GLASS, G);
  flat([[EAST, DOOR_TOP + .05, DOOR0], [EAST, DOOR_TOP + .05, DOOR1], [EAST, EAVE, DOOR1], [EAST, EAVE, DOOR0]], GLASS, G);
  flat([[WEST, EAVE, NORTH], [EAST, EAVE, NORTH], [CX, RIDGE, NORTH]], GLASS, G);   // the gable ends
  flat([[WEST, EAVE, SOUTH], [EAST, EAVE, SOUTH], [CX, RIDGE, SOUTH]], GLASS, G);
  flat([[WEST, EAVE, NORTH], [CX, RIDGE, NORTH], [CX, RIDGE, SOUTH], [WEST, EAVE, SOUTH]], GLASS, G); // the two roof sides
  flat([[EAST, EAVE, NORTH], [CX, RIDGE, NORTH], [CX, RIDGE, SOUTH], [EAST, EAVE, SOUTH]], GLASS, G);
  const glass = new T.Mesh(G.build(), glassMat);
  glass.renderOrder = 1;
  root.add(glass);

  // ---- the plaques: the six bed numbers and Flora's name, on one small picture so they are one draw call.
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 256;
  const g2 = cv.getContext('2d');
  g2.textAlign = 'center'; g2.textBaseline = 'middle'; g2.font = '700 96px Fredoka, "Trebuchet MS", sans-serif';
  for (let i = 0; i < 6; i++) { g2.fillStyle = '#ffffff'; g2.fillRect(i * 128, 0, 128, 128); g2.fillStyle = '#2f7a43'; g2.fillText(String(i + 1), i * 128 + 64, 66); }
  g2.fillStyle = '#2f7a43'; g2.fillRect(0, 128, 512, 128);
  g2.fillStyle = '#f4fff0'; g2.font = '700 80px Fredoka, "Trebuchet MS", sans-serif'; g2.fillText('Flora', 256, 194);
  const AP = [], AU = [], AI = [];
  const plate = (c, u0, v0, u1, v1) => {              // c: bottom-left, bottom-right, top-right, top-left corners
    const k = AP.length / 3;
    for (const p of c) AP.push(p[0], p[1], p[2]);
    AU.push(u0, v0, u1, v0, u1, v1, u0, v1); AI.push(k, k + 1, k + 2, k, k + 2, k + 3);
  };
  const PW = .36, PY = .42;
  BED.forEach((b, i) => {                             // each plate stands on the side of its bed that faces the aisle
    const zc = b.z + .95 * b.dir, r = b.dir > 0 ? PW / 2 : -PW / 2;
    plate([[b.x - r, PY - PW / 2, zc], [b.x + r, PY - PW / 2, zc], [b.x + r, PY + PW / 2, zc], [b.x - r, PY + PW / 2, zc]], i / 8, .5, (i + 1) / 8, 1);
  });
  { const x = FLORA_TABLE[1] + .02, y = .55, h = .15, w = .6; // Flora's name, on the front of her table, facing the door
    plate([[x, y - h, CZ + w], [x, y - h, CZ - w], [x, y + h, CZ - w], [x, y + h, CZ + w]], 0, 0, .5, .5); }
  const plaqueGeo = new T.BufferGeometry();
  plaqueGeo.setAttribute('position', new T.BufferAttribute(new Float32Array(AP), 3));
  plaqueGeo.setAttribute('uv', new T.BufferAttribute(new Float32Array(AU), 2));
  plaqueGeo.setIndex(AI);
  root.add(new T.Mesh(plaqueGeo, new T.MeshBasicMaterial({ map: ctx.canvasTex(cv), side: T.DoubleSide })));

  // The sign over the door, readable from the garden path. Only its front side is kept, as in the other features.
  const sign = ctx.sign('Greenhouse', 4.2, .8, '#f4fff0', '#2f7a43');
  sign.children[0]?.removeFromParent(); sign.position.set(EAST + .2, 3.2, CZ); sign.rotation.y = Math.PI / 2; root.add(sign);

  // The walls stop the player. The door is free, 4 m wide.
  ctx.colliders.push(
    { x0: WEST - .15, x1: WEST + .15, z0: NORTH, z1: SOUTH, y0: 0, y1: EAVE },
    { x0: WEST, x1: EAST, z0: NORTH - .15, z1: NORTH + .15, y0: 0, y1: EAVE },
    { x0: WEST, x1: EAST, z0: SOUTH - .15, z1: SOUTH + .15, y0: 0, y1: EAVE },
    { x0: EAST - .15, x1: EAST + .15, z0: NORTH, z1: DOOR0, y0: 0, y1: EAVE },
    { x0: EAST - .15, x1: EAST + .15, z0: DOOR1, z1: SOUTH, y0: 0, y1: EAVE });

  // ---- Flora: one of the game's people, with a straw hat and round glasses. She breathes, and turns to the player when they are near.
  const flora = ctx.person({ shirt: '#ffffff', apron: '#4f9c48', pants: '#3f5fa8', hairC: '#7a4a2a', long: true });
  const extra = new Mesher(), ring = new T.TorusGeometry(.068, .011, 6, 16);
  extra.at(new T.CylinderGeometry(.47, .5, .035, 18), 0, 1.9, 0, '#e8c36a').at(new T.CylinderGeometry(.25, .29, .2, 16), 0, 2, 0, '#f0d083').at(new T.CylinderGeometry(.292, .295, .06, 16), 0, 1.94, 0, '#4f9c48');
  for (const x of [-.066, .066]) extra.at(ring, x, 1.655, .262, '#8a5a3b'); extra.box(0, 1.65, .262, .03, .012, .012, '#8a5a3b');
  flora.add(new T.Mesh(extra.build(), mat));
  flora.position.set(FLORA.x, 0, FLORA.z); flora.rotation.y = Math.PI / 2; // she faces +x, the door
  root.add(flora);

  // ---- the beds: the plants grow in them, one bed at a time. Each bed has a sprout and a flower, and only one shows.
  const sproutM = new Mesher(), sproutLeaf = new T.SphereGeometry(.08, 6, 4);
  sproutM.box(0, 0, 0, .025, .22, .025, '#5a9e43');
  sproutM.at(sproutLeaf, -.05, .2, 0, '#7fc35a', 0, new T.Vector3(1.4, .5, .8));
  sproutM.at(sproutLeaf, .05, .16, 0, '#8fd16a', 0, new T.Vector3(1.4, .5, .8));
  const sproutGeo = sproutM.build();
  const spr = [], flo = [], shown = Array(6).fill(null), stageShown = Array(6).fill(-1);
  BED.forEach((b, i) => {
    const s = new T.Mesh(sproutGeo, mat); s.position.set(b.x, BED_TOP, b.z); s.visible = false; root.add(s); spr.push(s);
    const f = new T.Mesh(GEO_FAR.rose, ctx.flowerMat); f.position.set(b.x, BED_TOP, b.z); f.rotation.y = b.dir > 0 ? 0 : Math.PI; f.visible = false; root.add(f); flo.push(f);
  });
  // Shapes differ in size, so scale each one so its longest side is FLOWER_H. Tall stems and wide heads both fit.
  const sizes = new Map();
  const heightScale = id => {
    let k = sizes.get(id);
    if (k === undefined) {
      const g = GEO_FAR[id]; g.computeBoundingBox(); const bb = g.boundingBox;
      k = FLOWER_H / Math.max(1e-3, bb.max.x - bb.min.x, bb.max.y - bb.min.y, bb.max.z - bb.min.z); sizes.set(id, k);
    }
    return k;
  };
  // Stage 0 to 2: sprout. 3 to 6: flower, getting bigger. Ready is the last stage.
  const stageOf = p => {
    const f = p.ready ? 1 : 1 - p.t / F.growSeconds(p.id);
    return f < .5 ? Math.min(2, Math.floor(f * 6)) : 3 + Math.min(3, Math.floor((f - .5) * 8));
  };
  const show = i => {
    const p = st().plants[i];
    if (!p) { shown[i] = null; spr[i].visible = false; flo[i].visible = false; stageShown[i] = -1; return; }
    if (p.id !== shown[i]) { shown[i] = p.id; flo[i].geometry = GEO_FAR[p.id]; stageShown[i] = -1; }
    const s = stageOf(p);
    if (s === stageShown[i]) return;
    stageShown[i] = s;
    if (s < 3) { flo[i].visible = false; spr[i].visible = true; spr[i].scale.setScalar(SPROUT[s]); }
    else { spr[i].visible = false; flo[i].visible = true; flo[i].scale.setScalar(BLOOM[s - 3] * heightScale(p.id)); }
  };

  // ---- names: the save's names go into D.mixNames, so every mixed flower shows its name.
  function syncNames() {
    const names = st().names;
    for (const k of Object.keys(D.mixNames)) delete D.mixNames[k];
    for (const k of Object.keys(names)) D.mixNames[k] = names[k];
  }

  // ---- the page helpers
  const bedNo = a => { const n = Math.floor(Number(a)); return n >= 1 && n <= F.BEDS ? n : 1; };
  const parents = id => D.mixParts(id).map(x => D.BY_ID[x]);
  const pageOpen = () => !!document.querySelector('.mx');
  let sel = { a: null, b: null }, armed = 0;          // the two flowers Flora has in her hands, and a bed about to be dug up
  const BED_SPOT = (i, y) => [BED[i].x, y, BED[i].z];

  function pick(i) {
    const S = st(), p = S.plants[i], s = ctx.S;
    if (!p || !p.ready) return;
    if (s.hand.length >= D.HAND_MAX) return ctx.no('Your hands are full');
    const id = p.id, first = !S.found[id], name = D.BY_ID[id].name;
    s.hand.push({ id, src: 'g' });
    S.found[id] = F.countUp(S.found, id);
    S.plants[i] = F.picked(p);
    ctx.play('pick');
    ctx.life.burst(BED[i].x, BED_TOP + .7, BED[i].z, ['#ffd34d', '#ffffff', '#ff8dbb'], 26, .8);
    ctx.changed();
    if (first) { ctx.ui.banner('New flower!', name); ctx.ui.open('mixname', id); }
    else ctx.ui.toast(`Picked a ${name}. It's in your hand`);
  }

  // ---- the beds as targets. A bed with no plant has no target. Each is one object, so targets() hands out the same ones.
  const bedTarget = i => ({
    at: BED_SPOT(i, 1), r: 2.4,
    get label() { const p = st().plants[i]; return p && p.ready ? 'Pick' : 'Growing'; },
    get title() { const p = st().plants[i]; if (!p) return `Bed ${i + 1}`; const [a, b] = parents(p.id); return `${a.name} in ${b.name.toLowerCase()} colours`; },
    get sub() { const p = st().plants[i]; if (!p) return ''; return p.ready ? 'Ready to pick' : `Ready in ${F.clock(p.t / Math.max(.01, D.nature.grow))}`; },
    act() { const p = st().plants[i]; if (p && p.ready) return pick(i); ctx.ui.open('mixbed', i + 1); }
  });
  const beds = BED.map((_, i) => bedTarget(i));
  // Flora, the one you talk to. Her sub line says when a new flower is ready.
  const talk = { at: [FLORA.x, 1.3, FLORA.z], r: 3.5, label: 'Talk', title: 'Flora',
    get sub() { return st().plants.some(p => p && p.ready) ? 'A new flower is ready!' : 'Mixes two flowers into a new one'; },
    act: () => ctx.ui.open('mix') };
  const live = [];

  // ---- the pages
  function bedPage(n, h) {                            // a bed that is growing: its picture, the time and Dig it up
    const S = st(), p = S.plants[n - 1], [a, b] = parents(p.id), grow = Math.max(.01, D.nature.grow);
    const status = p.ready ? 'Ready now. Tap Pick on the bed.' : `Next flower in <b data-mxt="${n - 1}">${F.clock(p.t / grow)}</b>`;
    const dig = armed === n
      ? `<p class="mx-warn">Really dig it up?</p><div class="acts">${h.btn('mix.digYes:' + n, 'Yes, dig it up', 'main')}${h.btn('mix.digNo', 'No', 'line')}</div>`
      : `<div class="acts">${h.btn('mix.dig:' + n, 'Dig it up', 'bare')}</div>`;
    return `<div class="mx"><div class="mx-row"><div class="mx-big">${h.icon(p.id)}</div>
      <section class="box mx-panel"><h3>${h.esc(a.name)} in ${h.esc(b.name.toLowerCase())} colours</h3>
      <p>${status}</p><p>${p.left} ${p.left === 1 ? 'flower' : 'flowers'} to go</p>${dig}
      <div class="acts">${h.btn('mix.list', 'My flowers', 'line')}</div></section></div></div>`;
  }

  function floraPage(h) {                             // Flora: two flowers go in Shape and Colours, and she plants the new one
    const S = st(), list = F.available(ctx.S.hand, ctx.S.table), full = F.firstFree(S.plants) < 0;
    const has = id => id && list.some(k => k.id === id) ? id : null;
    sel.a = has(sel.a); sel.b = has(sel.b);
    const a = sel.a, b = sel.b, mixed = a && b && !F.mixProblem(a, b) ? D.mixId(a, b) : null;
    const ready = !!mixed && !!F.takeTwo(ctx.S.hand, ctx.S.table, a, b);
    const slot = (id, which, label) => `<button class="mx-slot${id ? ' on' : ''}" data-a="mix.clear:${which}"${id ? '' : ' disabled'} aria-label="${label}: ${id ? h.esc(D.BY_ID[id].name) + ', tap to empty it' : 'empty'}">
      <span class="mx-pic">${id ? h.icon(id) : '<span class="mx-q">?</span>'}</span>
      <span class="mx-words"><small>${label}</small><b>${id ? h.esc(D.BY_ID[id].name) : 'Tap a flower'}</b></span></button>`;
    const kinds = list.map(({ id, n: count }) => {
      const on = id === a || id === b, name = h.esc(D.BY_ID[id].name);
      return `<button class="mx-kind${on ? ' on' : ''}" data-a="mix.add:${id}" aria-pressed="${on}" aria-label="${name}, you have ${count}">
        ${h.icon(id)}<b>${name}</b><i>${count}</i></button>`;
    }).join('');
    let help;
    if (full) help = '';
    else if (list.length < 2) help = 'Bring two different flowers. Pick them in the garden, or buy them at the shop.';
    else if (!a || !b) help = 'Tap two flowers below. The first goes in Shape, the second in Colours.';
    else help = `A new flower with the shape of ${h.esc(D.BY_ID[a].name)} and the colours of ${h.esc(D.BY_ID[b].name)}. It grows in ${F.clock(F.growSeconds(mixed))}.`;
    const big = mixed ? h.icon(mixed) : '<span class="mx-q">?</span>';
    const say = full ? '<p class="mx-warn">All beds are full. Pick the flowers that are ready.</p>' : '<p class="mx-say">Bring me two flowers and I make a new one!</p>';
    return `<div class="mx mx-mix">${say}
      <div class="mx-top">
        <div class="mx-slots">${slot(a, 'a', 'Shape')}${slot(b, 'b', 'Colours')}</div>
        <div class="mx-result"><div class="mx-big">${big}</div><small>${mixed ? h.esc(D.BY_ID[mixed].name) : 'Your new flower'}</small>${mixed ? `<small class="mx-sell">Sells for ${h.money(D.BY_ID[mixed].value)}</small>` : ''}</div>
        <div class="mx-go">${h.btn('mix.swap', 'Swap', 'line', !a && !b)}${h.btn('mix.plant', 'Give them to Flora', 'main', !ready || full)}${h.btn('mix.list', 'My flowers', 'bare')}</div>
      </div>
      <p class="mx-help">${help}</p>
      <div class="mx-list">${kinds}</div>
    </div>`;
  }

  const pageDefs = {
    mix(arg, h) { return ['Flora', floraPage(h)]; },
    mixbed(arg, h) {
      const n = bedNo(arg), S = st();
      if (!S.plants[n - 1]) return [`Bed ${n}`, `<div class="mx"><section class="box mx-panel"><h3>Bed ${n} is empty</h3><p>Give two flowers to Flora and the new one grows here.</p><div class="acts">${h.btn('mix.list', 'My flowers', 'line')}</div></section></div>`];
      return [`Bed ${n}`, bedPage(n, h)];
    },
    mixes(arg, h) {
      const S = st(), ids = Object.keys(S.found).sort((x, y) => D.BY_ID[x].rarity - D.BY_ID[y].rarity || D.BY_ID[x].name.localeCompare(D.BY_ID[y].name));
      const cards = ids.map(id => {
        const f = D.BY_ID[id], name = h.esc(f.name);
        return `<button class="mx-card" data-a="mix.open:${id}" aria-label="${name}, picked ${S.found[id]} times">
          <span class="mx-ic">${h.icon(id)}</span><b>${name}</b><small>${h.money(f.value)}, picked ${S.found[id]}</small></button>`;
      }).join('');
      return ['My flowers', `<div class="mx"><p class="mx-help">${ids.length ? 'Tap a flower to name it.' : ''}</p>${cards
        ? `<div class="mx-grid">${cards}</div>`
        : '<section class="box mx-panel"><h3>None yet</h3><p>Give two flowers to Flora to make a new one. It shows up here.</p></section>'}</div>`];
    },
    mixname(arg, h) {
      const id = String(arg), S = st(), mixed = D.mixParts(id);
      if (!mixed || !S.found[id]) return ['Your new flower', `<div class="mx"><section class="box mx-panel"><h3>Not found</h3><p>Pick this flower first.</p><div class="acts">${h.btn('mix.list', 'My flowers', 'line')}</div></section></div>`];
      const f = D.BY_ID[id], [a, b] = parents(id), n = S.found[id];
      return [f.name, `<div class="mx mx-name"><div class="mx-row"><div class="mx-big">${h.icon(id)}</div>
        <section class="box mx-panel"><h3>${h.esc(f.name)}</h3>
        <p>Shape of ${h.esc(a.name)}, colours of ${h.esc(b.name)}</p>
        <p>Sells for ${h.money(f.value)}. Picked ${n} ${n === 1 ? 'time' : 'times'}.</p>
        <label class="mx-label"><b>Its name</b><input id="mixname" maxlength="${F.NAME_MAX}" value="${h.esc(f.name)}" autocomplete="off" spellcheck="false" enterkeyhint="done"></label>
        <div class="acts">${h.btn('mix.save:' + id, 'Save name', 'main')}${h.btn('mix.list', 'My flowers', 'line')}</div></section></div></div>`];
    }
  };

  // Typing in the name box must not walk the player or open the flower book.
  document.addEventListener('keydown', e => { if (e.target?.id === 'mixname') e.stopPropagation(); }, true);

  const actions = {
    add(id) {
      const list = F.available(ctx.S.hand, ctx.S.table);
      if (!F.mixable(id) || !list.some(k => k.id === id)) return;
      if (sel.a === id || sel.b === id) return ctx.no('Two of the same kind can’t be mixed');
      if (!sel.a) sel.a = id; else if (!sel.b) sel.b = id; else return ctx.no('Both slots are full. Tap one to empty it');
      ctx.play('place'); ctx.changed();
    },
    clear(w) { if (w === 'a') sel.a = null; else sel.b = null; ctx.play('place'); ctx.changed(); },
    swap() { [sel.a, sel.b] = [sel.b, sel.a]; ctx.play('place'); ctx.changed(); },
    plant() {                                         // Give them to Flora: she plants the new one in the first free bed
      const S = st(), s = ctx.S, n = F.firstFree(S.plants);
      if (n < 0) return ctx.no('All beds are full. Pick the flowers that are ready.');
      if (!sel.a || !sel.b) return ctx.no('Pick two flowers first');
      const bad = F.mixProblem(sel.a, sel.b);
      if (bad) return ctx.no(bad);
      const plan = F.takeTwo(s.hand, s.table, sel.a, sel.b);
      if (!plan) return ctx.no('Bring two different flowers');
      const id = D.mixId(sel.a, sel.b);
      s.hand = plan.hand; s.table = plan.table;
      S.plants[n] = F.newPlant(id);
      sel = { a: null, b: null }; armed = 0;
      ctx.play('place');
      ctx.life.burst(BED[n].x, BED_TOP + .5, BED[n].z, ['#ffd34d', '#ffffff', '#8fd16a'], 20, .7);
      ctx.ui.close(); ctx.ui.toast(`Lovely! Look at bed ${n + 1}.`);
      ctx.changed();
    },
    dig(x) { armed = bedNo(x); ctx.changed(); },
    digNo() { armed = 0; ctx.changed(); },
    digYes(x) {
      const n = bedNo(x), S = st();
      if (!S.plants[n - 1]) return;
      S.plants[n - 1] = null; armed = 0; ctx.play('no');
      ctx.ui.close(); ctx.ui.toast('Dug up. The bed is empty now'); ctx.changed();
    },
    list() { ctx.ui.open('mixes'); },
    open(id) { ctx.ui.open('mixname', id); },
    save(id) {
      const S = st();
      if (!D.mixParts(id) || !S.found[id]) return;
      const input = document.getElementById('mixname'), name = F.cleanName(input ? input.value : '');
      if (name) S.names[id] = name; else delete S.names[id];
      syncNames(); ctx.play('place'); ctx.changed();
      ctx.ui.toast(name ? `Saved: ${name}` : 'Back to its first name');
    }
  };

  let clockIn = 0;
  syncNames();
  for (let i = 0; i < F.BEDS; i++) show(i);

  return {
    update(dt, t, playing) {
      const S = st(), P = ctx.P;
      // The house is only drawn close by, and not while the player is in the shop.
      root.visible = !ctx.inShop() && Math.hypot(P.x - CX, P.z - CZ) < 45;
      // The two lanterns light the inside at night, so the house glows a little warm then.
      lightMat.color.setScalar(.06 + .94 * sky.night);  // the lights and pools shine at night, barely show by day
      if (playing) {
        for (let i = 0; i < F.BEDS; i++) {
          const p = S.plants[i];
          // A flower that just became ready sparkles once. The page is redrawn so it says Pick.
          if (p && F.advance(p, dt * D.nature.grow)) {
            ctx.life.burst(BED[i].x, BED_TOP + .6, BED[i].z, ['#ffd34d', '#ffffff', '#ff8dbb'], 24, .8);
            if (pageOpen()) ctx.changed();
          }
        }
        // The clock on an open page changes once every quarter second, in place, so the page is not redrawn.
        if ((clockIn -= dt) <= 0) {
          clockIn = .25;
          const el = document.querySelector('[data-mxt]');
          if (el) { const p = S.plants[+el.dataset.mxt]; if (p && !p.ready) el.textContent = F.clock(p.t / Math.max(.01, D.nature.grow)); }
        }
      }
      for (let i = 0; i < F.BEDS; i++) show(i);
      if (root.visible) {
        // Flora breathes, and turns to the player when they are near, but not past the side of her table.
        flora.userData.pose(t, false);
        const dx = P.x - FLORA.x, dz = P.z - FLORA.z;
        let want = Math.PI / 2;
        if (Math.hypot(dx, dz) < 10) want = Math.min(Math.PI / 2 + .7, Math.max(Math.PI / 2 - .7, Math.atan2(dx, dz)));
        flora.rotation.y += (want - flora.rotation.y) * Math.min(1, dt * 3);
      }
    },
    refresh() { syncNames(); for (let i = 0; i < F.BEDS; i++) show(i); },
    targets() {                                       // Flora always, and the beds that have a plant in them
      live.length = 0; live.push(talk);
      for (let i = 0; i < F.BEDS; i++) if (st().plants[i]) live.push(beds[i]);
      return live;
    },
    goal() { return null; },
    pages: pageDefs,
    actions
  };
}
