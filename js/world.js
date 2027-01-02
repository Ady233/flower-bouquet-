// The street, the nine-floor shop, the garden, and everything you can bump into.
import * as T from '../vendor/three.js';
import { Mesher, inPieces } from './mesher.js';
import { GEO_FAR } from './flowers3d.js';
import { leafBall, crown, treeGeo } from './trees.js';
import { seasonal } from './sky.js';
import { PROPS } from './props.js';
import { FLOWERS, shopPrice, FLOOR_COST, FLOOR_NAMES, FLOORS as NF, YARD, POND, FOUNTAIN, GAZEBO, BLANKET, HIVES, TREES, GREENHOUSE, FARM, MILL, BAKERY, CAFE, SPOTS, pathX } from './data.js';

export const FH = 4.5; // floor height
export const colliders = []; // { x0,x1,y0,y1,z0,z1, on? }
export const circles = []; // [x, z, radius]
export const platforms = []; // { x0, x1, z0, z1, h }: low stages you can step onto
const solid = (x, z, w, d, y0 = 0, y1 = 2.4, extra = {}) => {
  const c = { x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, y0, y1, ...extra };
  colliders.push(c); return c;
};
// Stairs take turns: left, right, left... f counts from 0, so floor f has the hole that the stairs below it come up through.
const inHole = (f, x, z) => z > -4 && z < 5 && (f % 2 ? x < -9 : x > 9);

// Height of the floor under (x, z) for someone whose feet are at y.
export function groundAt(x, z, y) {
  let h = 0; const top = y + 0.6;
  for (const p of platforms) if (x > p.x0 && x < p.x1 && z > p.z0 && z < p.z1 && p.h <= top) h = p.h;
  if (Math.abs(x) <= 12 && Math.abs(z) <= 10) {
    for (let f = 1; f < NF; f++) {
      if (!inHole(f, x, z)) { if (f * FH <= top) h = Math.max(h, f * FH); }
      else { const r = (f - 1) * FH + (5 - z) / 9 * FH; if (r <= top) h = Math.max(h, r); }
    }
  }
  return h;
}
export const inShop = (x, z) => Math.abs(x) < 12 && Math.abs(z) < 10;

// ---------- signs ----------
function textCanvas(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c;
}
export function canvasTex(c) { const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; }
const FONT = 'Fredoka, "Trebuchet MS", sans-serif';
// Largest font up to `size` px that keeps the text inside `room` px.
function fitText(g, text, size, room, weight = 600) {
  g.font = `${weight} ${size}px ${FONT}`; const wide = g.measureText(text).width;
  if (wide > room) g.font = `${weight} ${Math.floor(size * room / wide)}px ${FONT}`;
}
export function sign(text, w, h, bg = '#ffffff', fg = '#4a2140', sub) {
  const px = 200, c = textCanvas(w * px, h * px, (g, W, H) => {
    const edge = Math.min(W, H) * .05, room = W - H * .3 - edge * 2; // empty space on both sides
    g.fillStyle = bg; g.beginPath(); g.roundRect(4, 4, W - 8, H - 8, H * .2); g.fill();
    if (h > .7) { g.strokeStyle = fg; g.globalAlpha = .35; g.lineWidth = edge * .4; g.beginPath(); g.roundRect(edge + 4, edge + 4, W - 2 * edge - 8, H - 2 * edge - 8, H * .15); g.stroke(); g.globalAlpha = 1; }
    g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
    fitText(g, text, H * (sub ? .36 : .58), room); g.fillText(text, W / 2, H * (sub ? .4 : .53));
    if (sub) { fitText(g, sub, H * .2, room * .94, 500); g.fillText(sub, W / 2, H * .7); }
  });
  const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: canvasTex(c), transparent: true }));
  const back = new T.Mesh(m.geometry, m.material); back.rotation.y = Math.PI; m.add(back); // readable from behind too
  return m;
}

// ---------- shop shelves ----------
const stand = (x, z, f) => ({ x, z, y: (f - 1) * FH, f });
const SPOT_LIST = [
  ...[4, 0, -4].flatMap(z => [stand(-6.9, z, 1), stand(-3.9, z, 1)]), ...[4, .8, -2.4, -5.6].map(z => stand(4.1, z, 1)),
  ...Array.from({ length: NF - 1 }, (_, i) => i + 2).flatMap(f => [[-6, 5.5], [-2, 6.5], [2, 6.5], [6, 5.5], [-6, .5], [6, .5], [-6, -4.8], [-2, -6.2], [2, -6.2], [6, -4.8]].map(([x, z]) => stand(x, z, f)))
];
export const STANDS = FLOWERS.map((x, i) => {
  const s = { ...SPOT_LIST[i], id: x.id, slots: [] };
  for (let k = 0; k < 8; k++) s.slots.push({ x: s.x - .63 + (k % 4) * .42, y: s.y + .62, z: s.z + (k < 4 ? .24 : -.24), wait: 0 });
  return s;
});

// The free parts of the workbench: two rows left of the bouquet, one in front of the paper rolls.
export const BENCH_TOP = .97, BENCH_ROWS = [{ x0: 6.76, x1: 7.78, z0: -4, z1: -3.33 }, { x0: 8.45, x1: 9.64, z0: -4.1, z1: -3.33 }, { x0: 6.76, x1: 7.78, z0: -4.67, z1: -4.02 }].map(r => ({ ...r, y: BENCH_TOP }));
export const PLACES = {
  door: [0, 1.5, 9.5], back: [0, 1.5, -10.5], bench: [8.2, 1.3, -4], cashier: [9, 1.5, 5.2],
  board: [11.7, 1.7, .6], ipad: [8.75, 1.4, 6.55], lift: [10, 1.5, -9.4], gates: Object.fromEntries(Array.from({ length: NF - 1 }, (_, i) => [i + 2, [i % 2 ? 10.5 : -10.5, i * FH + 1.2, 5.6]])), waitA: [-5.2, 0, 8.2], waitB: [-7.8, 0, 8.2]
};

export function buildWorld(scene) {
  // M is everything with light on it. The parts of the shop go into one mesh for each floor, so far-off floors needn't be drawn.
  const M = new Mesher(), storeys = Array.from({ length: NF + 1 }, () => new Mesher()), fluff = new Mesher(), G = new Mesher(); // G is unlit: lamps, clouds
  const tags = [], tag = (o, f) => { tags.push([o, f * FH]); scene.add(o); }; // signs inside the shop, only drawn on the floors near you and not from the back of the garden
  // low = plants at street level. They have their own mesh, because you can't see them from the floors above.
  const low = new Mesher(), plants = new Set([...Object.values(GEO_FAR), ...['green', 'fresh', 'pink'].flatMap(k => [leafBall(k), crown(k)])]);
  M.add = (geo, m, ...rest) => { const [x, y, z] = m.elements.slice(12); if (y < 4 && plants.has(geo)) { low.add(geo, m, ...rest); return M; } const f = Math.abs(x) < 13 && Math.abs(z) < 11.2 ? Math.max(0, Math.min(NF, Math.floor((y + .35) / FH))) : 0; storeys[f].add(geo, m, ...rest); return M; };
  const ico = new T.IcosahedronGeometry(1, 1), cyl = new T.CylinderGeometry(1, 1, 1, 12), speck = new T.IcosahedronGeometry(1, 0);
  const V = (x, y, z) => new T.Vector3(x, y, z), rnd0 = i => { const q = Math.sin(i * 91.7 + 4) * 43758.5; return q - Math.floor(q); };
  const pole = (x, y, z, r, h, c, r2 = r) => M.at(cyl, x, y + h / 2, z, c, 0, V(r, h, r2));
  const plane = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const flat = (x, y, z, w, d, c) => M.at(plane, x, y, z, c, 0, V(w, 1, d));

  // --- ground and street ---
  flat(0, -.02, -45, 260, 250, '#8ccf63'); // reaches well past the windmill, the farm and the greenhouse
  flat(0, 0, 14, 90, 8, '#e6dccf'); flat(0, 0, 24, 160, 12, '#5d6170');
  for (let i = -9; i <= 9; i++) { flat(i * 4, .01, 24, 2, .22, '#f6e58d'); flat(i * 4, .011, 14, .06, 8, '#cfc3b4'); }
  M.box(0, 0, 18.1, 160, .14, .3, '#cfc6bb'); M.box(0, 0, 30, 160, .14, .3, '#cfc6bb');
  for (let i = -3; i <= 3; i++) flat(i * .9, .012, 24, .5, 11, '#ffffff');
  flat(0, 0, 33, 160, 6, '#e6dccf');
  const house = (x, z, w, h, d, c, roof) => {
    const s = Math.sign(z - 0) > 0 ? -1 : 1, fz = z + s * d / 2;
    M.box(x, 0, z, w, h, d, c); M.box(x, h, z, w + .6, .5, d + .6, roof);
    for (let fy = 1; fy < h - 2; fy += 3.2) for (let k = -1; k <= 1; k++) { M.box(x + k * w * .3, fy + .4, fz, w * .18, 1.6, .14, '#ffffff'); M.box(x + k * w * .3, fy + .52, fz + s * .04, w * .14, 1.36, .14, '#8fc7ea'); }
  };
  [[-30, 9, '#ffd59e', '#e07a5f'], [-19, 12, '#a9d6e5', '#457b9d'], [-8, 8, '#f7b2bd', '#b5506d'], [3, 11, '#d9c7f2', '#7b5ea7'], [14, 9, '#b9e3c6', '#4c956c'], [26, 13, '#ffe08a', '#d98b26']].forEach(([x, h, c, r]) => house(x, 41, 10, h, 9, c, r));
  // The auction house and the art gallery stand on both sides of the shop, see auction.js and gallery.js

  // Trees are collected here and drawn as a few instanced meshes at the end.
  const trees = { green: [], fresh: [], pink: [], greenFar: [], pinkFar: [] };
  const tree = (x, z, s = 1, kind = 'green') => trees[kind].push([x, z, s]);
  const bush = (to, x, y, z, r, kind, i = 0) => to.at(leafBall(kind), x, y, z, null, i * 1.7, V(r, r * .9, r));
  for (const x of [-15.5, 15.5]) { tree(x, 14.5, .9, 'pink'); }
  [[-26, 16], [27, 16], [-34, 31.5], [-12, 34], [9, 34], [21, 32]].forEach(([x, z], i) => tree(x, z, 1.1, i % 2 ? 'fresh' : 'green'));
  for (const x of [-8.5, 8.5]) { // street lamps and benches
    pole(x, 0, 17.2, .07, 3.4, '#3d4457'); G.at(ico, x, 3.6, 17.2, '#fff3c4', 0, .26);
    M.box(x, .42, 15.4, 2, .1, .5, '#b9773f'); M.box(x, .1, 15.4, 1.6, .34, .3, '#3d4457');
  }
  for (let i = 0; i < 9; i++) for (let k = 0; k < 4; k++) fluff.at(ico, -70 + i * 18 + k * 2.6, 34 + (i * 5) % 9 + (k % 2), -60 + (i * 37) % 120, '#ffffff', k, V(3.2 - Math.abs(k - 1.5), 1.3, 2));

  // parked cars, hot dog stand and traffic lights
  const prop = (to, k, x, z, ry = 0) => to.at(PROPS[k], x, 0, z, null, ry);
  prop(M, 'van', 10, 19.5, Math.PI / 2); solid(10, 19.5, 5.4, 2.4); prop(M, 'sedan', -11.5, 19.5, Math.PI / 2); solid(-11.5, 19.5, 4.4, 2.1); prop(M, 'hatch', 11.5, 28.6, -Math.PI / 2); solid(11.5, 28.6, 4.2, 2);
  for (let i = 0; i < 15; i++) M.at(GEO_FAR[['tulip', 'rose', 'sunflower', 'peony', 'cosmos'][i % 5]], 7.75 + (i % 5) * .42, 1.05, 18.95 + Math.floor(i / 5) * .55, null, i, 1.1);
  M.box(8.6, .83, 19.5, 2.2, .22, 1.7, '#e2b07a'); M.box(8.6, 1.05, 19.5, 2.08, .015, 1.58, '#6b4630');
  prop(M, 'hotdog', -7.5, 32.4, Math.PI); solid(-7.5, 32.4, 2.1, 2.4);
  prop(M, 'light', -4.3, 17.3, Math.PI / 2); prop(M, 'light', 4.3, 30.7, -Math.PI / 2); circles.push([-4.3, 17.3, .3], [4.3, 30.7, .3]);

  // --- the shop ---
  const WALL = '#fff4ee', TRIM = '#e8638f', DEEP = '#a83a66';
  const inner = ['#ffdfe8', '#d9f2e4', '#e6dcfa', '#fff0c9', '#c9f0ee', '#d5d0ff', '#a9dcf5', '#ffd0e6', '#6f6ac0'], tiles = [['#fff7f0', '#f7d9dd'], ['#fbfff9', '#c9e8d2'], ['#fdf9ff', '#dac9f3'], ['#fffdf4', '#f7e2ab'], ['#f6fffe', '#a8e0db'], ['#efeaff', '#b7abf2'], ['#f0fbff', '#8fd0ee'], ['#fff6fb', '#ffb3d6'], ['#8f8bdc', '#5f5ab0']];
  // The way in (s = 1) and the way out to the backyard (s = -1): glass double doors standing open, with a window on each side.
  function entrance(s) {
    const z = 10 * s, GOLD = '#f2c14e', PINK = '#e8638f';
    for (const d of [-1, 1]) {
      // side window
      M.box(3.07 * d, 0, z, 1.55, .8, .3, WALL); M.box(3.07 * d, 0, z + .17 * s, 1.55, .8, .06, TRIM); M.box(3.07 * d, .8, z - .05 * s, 1.55, .08, .5, '#ffffff'); M.box(3.07 * d, .8, z, .07, 2.3, .1, '#ffffff'); M.box(3.07 * d, 1.95, z, 1.55, .07, .1, '#ffffff'); panes.push([3.07 * d, .85, z, 1.5, 2.2, .03]);
      // door post with a base and a cap
      M.box(2.13 * d, 0, z, .34, 3.02, .52, '#ffffff'); M.box(2.13 * d, 0, z, .44, .26, .62, DEEP); M.box(2.13 * d, 2.9, z, .44, .14, .62, DEEP); M.box(2.13 * d, .5, z + .265 * s, .14, 2.2, .02, PINK); M.box(2.13 * d, .5, z - .265 * s, .14, 2.2, .02, PINK);
      // open door: a pink frame around tall glass, hinged on the post
      const x = 1.98 * d, mid = z + (.28 + .86) * s, near = z + .36 * s, far = z + 1.92 * s;
      for (const q of [near, far]) M.box(x, .06, q, .09, 2.72, .17, PINK); for (const [y, h] of [[.06, .42], [1.3, .1], [2.62, .16]]) M.box(x, y, mid, .09, h, 1.72, PINK);
      M.box(x, .14, mid, .11, .24, 1.3, '#ffd0e0'); M.box(x, .48, mid, .045, 2.14, .05, '#ffffff'); panes.push([x, .48, mid, .03, 2.14, 1.5]);
      for (const e of [-1, 1]) { M.box(x + .085 * e, 1.02, far - .02 * s, .03, .62, .045, GOLD); for (const y of [1.04, 1.58]) M.box(x + .055 * e, y, far - .02 * s, .06, .04, .045, GOLD); }
      solid(x, mid, .12, 1.75, 0, 2.8);
      // a round little tree in a pot
      const px = 3.12 * d, pz = z + .98 * s; M.at(new T.CylinderGeometry(.33, .24, .5, 14), px, .27, pz, '#ffffff'); M.at(new T.CylinderGeometry(.36, .36, .09, 14), px, .52, pz, PINK); M.at(cyl, px, .53, pz, '#6b4630', 0, V(.3, .06, .3)); M.at(cyl, px, .92, pz, '#8a5a3b', 0, V(.045, .8, .045));
      M.at(crown('green'), px, 1.5, pz, null, d + s, V(.42, .42, .42)); M.at(crown('fresh'), px, 2.05, pz, null, d, V(.28, .28, .28)); for (let i = 0; i < 4; i++) M.at(GEO_FAR[['cosmos', 'daisy', 'crocus', 'tulip'][i]], px + Math.cos(i * 1.57 + .6) * .2, .5, pz + Math.sin(i * 1.57 + .6) * .2, null, i, .62); circles.push([px, pz, .36]);
    }
    // beam and the row of small windows above
    M.box(0, 3.02, z, 7.7, .16, .44, DEEP); M.box(0, 3.5, z, 7.7, .12, .4, '#ffffff'); for (let i = 0; i <= 10; i++) M.box(-3.8 + i * .76, 3.18, z, .07, .34, .12, '#ffffff'); panes.push([0, 3.18, z, 7.6, .33, .03]);
    // garland along the beam, on the outside
    for (let i = 0; i < 10; i++) { const x = -2.16 + i * .48, y = 3.1; bush(M, x, y, z + .28 * s, .21, i % 3 ? 'green' : 'fresh', i); if (i % 2) M.at(GEO_FAR[['rose', 'daisy', 'ranunculus'][(i >> 1) % 3]], x + .2, y - .22, z + .36 * s, null, s > 0 ? 0 : Math.PI, .62); }
    // threshold and doormat. The one in the garden lies on the deck.
    const up = s < 0 ? .05 : 0;
    M.box(0, 0, z, 3.9, .035, .56, '#c98d5c'); M.box(0, up, z + 1.15 * s, 2.5, .03, 1.15, DEEP); M.box(0, up + .005, z + 1.15 * s, 2.34, .03, 1, '#f7a8c4');
    const mat = sign(s > 0 ? 'Welcome' : 'Happy picking', 2, .62, '#f7a8c4', '#8f2750'); mat.children[0].removeFromParent(); mat.rotation.x = -Math.PI / 2; mat.position.set(0, up + .042, z + 1.15 * s); scene.add(mat);
  }
  const panes = [];
  for (let f = 0; f < NF; f++) {
    const y = f * FH;
    for (let x = -12; x < 12; x += 1.5) for (let z = -10; z < 10; z += 1) {
      if (f && inHole(f, x + .75, z + .5)) continue;
      flat(x + .75, y + (f ? .003 : .02), z + .5, 1.5, 1, tiles[f][(Math.floor(x / 1.5 + 100) + Math.floor(z / 2 + 100)) % 2]);
    }
    if (f) { // slab with a hole for the stairs
      const s = f % 2 ? 1 : -1, c = '#fffaf5';
      M.box(1.5 * s, y - .3, 0, 21, .297, 20, c); M.box(-10.5 * s, y - .3, -7, 3, .297, 6, c); M.box(-10.5 * s, y - .3, 7.5, 3, .297, 5, c);
    }
    for (const s of [-1, 1]) { // side walls, with a painted lining
      M.box(12.15 * s, y, 0, .3, FH, 20.6, WALL); M.box(11.97 * s, y, 0, .06, FH, 19.7, inner[f]); M.box(11.93 * s, y, 0, .06, .35, 19.7, '#ffffff');
    }
    for (const s of [-1, 1]) { // front and back walls with windows
      const z = 10 * s;
      for (let k = 0; k < 6; k++) {
        const x = -10 + k * 4, door = f === 0 && (k === 2 || k === 3), lift = s < 0 && k === 5;
        if (!door) M.box(x, y, z, 4, lift ? 3.6 : .8, .3, WALL);
        if (f === 0 && !door) M.box(x, 0, z + .17 * s, 4, .8, .06, TRIM);
        M.box(x, y + 3.6, z, 4, .9, .3, WALL);
        if (!door && !lift) { M.box(x, y + .8, z - .05 * s, 3.7, .08, .5, '#ffffff'); M.box(x, y + .8, z, .08, 2.8, .1, '#ffffff'); M.box(x, y + 2.7, z, 4, .08, .1, '#ffffff'); }
      }
      for (let k = 0; k <= 6; k++) if (!(f === 0 && k === 3)) M.box(-12 + k * 4, y, z, .36, FH, .42, '#ffffff');
      M.box(0, y + FH - .32, z + .2 * s, 24.8, .32, .3, TRIM);
      if (f === 0) entrance(s);
    }
    for (const [lx, lz] of [[-6, -5], [0, -5], [6, -5], [-6, 3], [6, 3]]) { pole(lx, y + FH - 1.05, lz, .015, .8, '#8b6b7c'); G.at(ico, lx, y + FH - 1.15, lz, '#fff2c9', 0, V(.3, .24, .3)); }
  }
  for (let i = 0; i < 26; i++) for (const s of [1, -1]) { // striped awnings
    const m = new T.Matrix4().makeRotationX(.5 * s); m.multiply(new T.Matrix4().makeScale(.95, .08, 1.7)).setPosition(-11.9 + i * .952, 3.75, 10.9 * s);
    M.add(new T.BoxGeometry(1, 1, 1), m, i % 2 ? '#ffffff' : TRIM);
  }
  const roof = NF * FH; M.box(0, roof, 0, 25, .4, 21, '#ffffff'); M.box(0, roof + .4, 0, 24, .15, 20, '#c9d6df');
  for (const s of [-1, 1]) { M.box(0, roof + .4, 10.3 * s, 25, .7, .3, TRIM); M.box(12.3 * s, roof + .4, 0, .3, .7, 20.6, TRIM); }
  M.box(0, 3 * FH - .5, 10.4, 13, 2.6, .5, DEEP); // the big sign hangs where you can read it from the street
  for (let i = 0; i < 9; i++) bush(M, -11 + i * 2.75, roof + .9, 9.6, .75, ['green', 'pink', 'fresh'][i % 3], i);
  const big = sign('Bouquet Shop', 12, 2.2, '#fff4f7', '#c2255c'); big.position.set(0, 3 * FH + .8, 10.7); scene.add(big);
  for (const s of [-1, 1]) for (let k = 0; k < 6; k++) { // roses on the roof edge and window boxes
    if (k === 2 || k === 3) continue;
    M.box(-10 + k * 4, .02, 10 * s + .75 * s, 3, .5, .7, '#b9773f');
    for (let q = 0; q < 6; q++) bush(M, -11.2 + k * 4 + q * .48, .5, 10.75 * s, .26, 'green', q); for (let q = 0; q < 8; q++) M.at(GEO_FAR[['cosmos', 'tulip', 'crocus', 'poppy'][(q + k) % 4]], -11.3 + k * 4 + q * .37, .38, (10.75 + (q % 2 - .5) * .24) * s, null, q, 1);
  }

  for (let i = 0; i < 4; i++) M.at(PROPS.basket, 3, .02 + i * .13, 8.8, null, i * .12); circles.push([3, 8.8, .3]);

  // stairs
  const stairs = (x, y, rail) => {
    for (let i = 0; i < 15; i++) { M.box(x, y, 5 - .3 - i * .6, 3, (i + 1) * .3 - .003, .6, i % 2 ? '#e9c79f' : '#dcb488'); M.box(x, y + (i + 1) * .3 - .06, 5 - i * .6, 3, .06, .05, DEEP); }
    const m = new T.Matrix4().makeRotationX(Math.atan2(4.5, 9)); m.multiply(new T.Matrix4().makeScale(.1, .1, 10.06)).setPosition(rail, y + 2.25 + 1.05, .5);
    M.add(new T.BoxGeometry(1, 1, 1), m, DEEP);
    for (let i = 0; i <= 6; i++) M.box(rail, y + i * .75, 5 - i * 1.5, .07, 1.05, .07, '#ffffff');
    for (let i = 0; i <= 9; i++) M.box(rail, y + FH, 5 - i, .06, 1, .06, '#ffffff');
    M.box(rail, y + FH + 1, .5, .1, .08, 9.1, DEEP); M.box(x, y + FH + 1, 5, 3, .08, .1, DEEP);
    for (let i = 0; i < 4; i++) M.box(x - 1.3 + i * .87, y + FH, 5, .06, 1, .06, '#ffffff');
    solid(rail, .5, .2, 9, y, y + FH + 2.4); solid(x, 5, 3, .2, y + FH + .1, y + FH + 2.4); solid(x, -3.95, 3, .12, y, y + 3.5);
  };
  for (let i = 0; i < NF - 1; i++) stairs(i % 2 ? 10.5 : -10.5, i * FH, i % 2 ? 9 : -9);

  // lift doors on each floor
  for (let f = 0; f < NF; f++) {
    const y = f * FH; M.box(10, y, -9.7, 2.6, 3.1, .5, '#d9b26a'); M.box(9.45, y + .05, -9.48, 1.05, 2.65, .14, '#c7d3de'); M.box(10.55, y + .05, -9.48, 1.05, 2.65, .14, '#b6c4d1');
    const s = sign(`Lift · Floor ${f + 1}`, 2, .42, '#4a2140', '#ffffff'); s.position.set(10, y + 2.92, -9.42); tag(s, f);
  }
  solid(10, -9.7, 2.6, .6, 0, roof);

  // shelves with their price tags
  STANDS.forEach((s, i) => {
    const wood = ['#d49a6a', '#c98d5c'][i % 2], soil = '#6b4630';
    M.box(s.x, s.y, s.z, 1.8, .16, 1.1, '#8a5a3b'); M.box(s.x, s.y + .16, s.z, 1.9, .5, 1.2, wood);
    for (const k of [-.5, 0, .5]) M.box(s.x + k * 1.2, s.y + .16, s.z, .05, .5, 1.24, '#f0c79b');
    M.box(s.x, s.y + .6, s.z, 1.74, .09, 1.04, soil); M.box(s.x, s.y + .62, s.z, 1.96, .06, 1.26, '#f0c79b');
    M.box(s.x, s.y + .625, s.z, 1.74, .075, 1.04, soil);
    solid(s.x, s.z, 1.9, 1.2, s.y + .1, s.y + 2.4);
  });
  for (let f = 1; f <= NF; f++) {
    const list = STANDS.filter(s => s.f === f), cw = 256, ch = 80;
    const c = textCanvas(cw, ch * list.length, g => list.forEach((s, i) => {
      const x = FLOWERS.find(q => q.id === s.id), y = i * ch;
      g.fillStyle = '#fffdf8'; g.fillRect(0, y, cw, ch); g.fillStyle = '#c2255c'; g.fillRect(168, y, 88, ch);
      g.textBaseline = 'middle'; g.fillStyle = '#4a2140'; fitText(g, x.name, 34, 144);
      g.textAlign = 'left'; g.fillText(x.name, 10, y + ch / 2); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = `600 36px ${FONT}`; g.fillText('$' + shopPrice(x.id), 212, y + ch / 2);
    }));
    const P = [], U = [];
    list.forEach((s, i) => {
      const v1 = 1 - i / list.length, v0 = 1 - (i + 1) / list.length;
      for (const [nx, nz] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
        const cx = s.x + nx * .985, cz = s.z + nz * .635, cy = s.y + .4, hw = .5, hh = .157, rx = nz, rz = -nx;
        const q = (a, b) => [cx + rx * a * hw, cy + b * hh, cz + rz * a * hw];
        P.push(...q(-1, -1), ...q(1, -1), ...q(1, 1), ...q(-1, -1), ...q(1, 1), ...q(-1, 1)); U.push(0, v0, 1, v0, 1, v1, 0, v0, 1, v1, 0, v1);
      }
    });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(U), 2));
    tag(new T.Mesh(g, new T.MeshBasicMaterial({ map: canvasTex(c) })), f - 1);
  }

  // cashier desk
  M.box(9, 0, 5.2, 1, 1, 4.4, TRIM); M.box(9, 1, 5.2, 1.2, .1, 4.6, '#ffffff'); for (let i = 0; i < 5; i++) M.box(8.48, .15, 3.6 + i * .8, .06, .7, .5, '#ffd6e2');
  M.box(9.05, 1.1, 4.2, .5, .32, .55, '#3d4457'); M.box(8.98, 1.42, 4.2, .12, .4, .5, '#2b3040'); M.box(8.91, 1.47, 4.2, .02, .3, .42, '#7ff0c0');
  solid(9, 5.2, 1.1, 4.5); solid(10.7, 7.5, 2.6, .2); solid(10.7, 3, 2.6, .2); M.box(10.7, 0, 7.5, 2.4, 1, .12, TRIM); M.box(10.7, 0, 3, 2.4, 1, .12, TRIM);
  // workbench. BENCH_ROWS in this file says where loose flowers can lie on it.
  M.box(8.2, .85, -4, 3, .12, 1.4, '#e9b67c'); M.box(8.2, .3, -4, 2.7, .08, 1.1, '#c98d5c');
  for (const a of [-1.35, 1.35]) for (const b of [-.55, .55]) M.box(8.2 + a, 0, -4 + b, .14, .86, .14, '#9c6a41');
  ['#ff8fb5', '#9ed9bf', '#ffe28a', '#9fd0f5'].forEach((c, i) => { const m = new T.Matrix4().makeRotationZ(Math.PI / 2); m.multiply(new T.Matrix4().makeScale(.07, .9, .07)).setPosition(9.1, 1.04 + (i > 1 ? .13 : 0), -4.4 + (i % 2) * .15); M.add(cyl, m, c); });
  solid(8.2, -4, 3, 1.4);
  // upgrades board
  M.box(11.85, .9, .6, .12, 1.9, 2.8, '#9c6a41');
  const ups = sign('Upgrades', 2.5, 1.6, '#3f7f5f', '#ffffff', 'Grow your shop'); ups.position.set(11.77, 1.85, .6); ups.rotation.y = -Math.PI / 2; scene.add(ups);
  // The middle of floors 2 to 6. Each is its own mesh, drawn only while you're on that floor.
  const middles = {};
  const onFloor = (f, build) => { const m = new Mesher(); build(m, (f - 1) * FH); middles[f] = new T.Mesh(m.build(), new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })); middles[f].receiveShadow = true; scene.add(middles[f]); };
  const planter = (m, y, c) => { const cy = (h0, r, h, k) => m.at(cyl, 0, y + h0 + h / 2, 0, k, 0, V(r, h, r)); cy(0, 1.7, .5, '#ffffff'); cy(.5, 1.55, .04, '#6b4630'); solid(0, 0, 3, 3, y + .1, y + 2.4); for (let i = 0; i < 12; i++) bush(m, Math.cos(i * .524) * 1.22, y + .6, Math.sin(i * .524) * 1.22, .28, c[i % c.length], i); };
  const ringOf = (m, y, ids, n, step, s) => { for (let i = 0; i < n; i++) m.at(GEO_FAR[ids[i % ids.length]], Math.cos(i * 2.4) * (.15 + i * step), y + .5, Math.sin(i * 2.4) * (.15 + i * step), null, i, s - i * .045); };
  onFloor(2, (m, y) => { planter(m, y, ['pink', 'green']); m.at(treeGeo('pink', 1), 0, y + .5, 0, null, 0, .62); });
  onFloor(3, (m, y) => { planter(m, y, ['green', 'fresh']); ringOf(m, y, ['lotus', 'daisy', 'orchid'], 14, .05, 1.9); });
  onFloor(4, (m, y) => { planter(m, y, ['fresh', 'green']); ringOf(m, y, ['foxglove', 'pansy', 'cornflower', 'magnolia'], 16, .055, 1.9); });
  onFloor(5, (M, y) => { planter(M, y, ['green', 'fresh']); for (let i = 0; i < 7; i++) M.at(cyl, Math.sin(i * .25) * .22, y + .65 + i * .3, 0, i % 2 ? '#a9794c' : '#93653c', 0, V(.13 - i * .008, .31, .13 - i * .008)); // a palm tree
    const frond = new T.ConeGeometry(.2, 1.5, 5).scale(1, 1, .25).rotateZ(-Math.PI / 2).translate(.7, 0, 0); for (let i = 0; i < 9; i++) M.add(frond, new T.Matrix4().makeRotationY(i * .7).multiply(new T.Matrix4().makeRotationZ(i % 2 ? -.5 : -.12)).setPosition(.22, y + 2.62, 0), i % 2 ? '#3f9a4c' : '#5cb95a');
    for (let i = 0; i < 3; i++) M.at(ico, .22 + Math.cos(i * 2.1) * .15, y + 2.46, Math.sin(i * 2.1) * .15, '#7a4a2a', 0, .11); for (let i = 0; i < 9; i++) M.at(GEO_FAR[['hibiscus', 'heliconia', 'plumeria'][i % 3]], Math.cos(i * .7) * .8, y + .5, Math.sin(i * .7) * .8, null, i, 1.5); });
  onFloor(6, (M, y) => { const gem = new T.ConeGeometry(.2, 1, 5); planter(M, y, ['pink']); for (let i = 0; i < 9; i++) { const r = i ? .55 : 0, h = i ? .9 + (i % 3) * .35 : 2.2; M.at(gem, Math.cos(i * .8) * r, y + .5 + h / 2, Math.sin(i * .8) * r, ['#b78bff', '#8fd8ff', '#ff9fd8'][i % 3], i, V(i ? .9 : 1.5, h, i ? .9 : 1.5)); } // glowing crystals
    for (let i = 0; i < 26; i++) G.at(speck, (rnd0(i) * 2 - 1) * 8.4, y + FH - .5 - rnd0(i + 40) * .7, (rnd0(i + 80) * 2 - 1) * 8, ['#fff3a8', '#ffffff', '#bfe6ff'][i % 3], 0, .05 + rnd0(i + 9) * .05); });

  onFloor(7, (M, y) => { planter(M, y, ['fresh', 'green']); // a coral reef
    const coral = (x, z, h, c) => { for (let k = 0; k < 7; k++) { const a = k * .9 + x * 3, t = .35 + (k % 3) * .22, l = h * (1 - t * .5); M.add(cyl, new T.Matrix4().makeTranslation(x, y + .5, z).multiply(new T.Matrix4().makeRotationY(a)).multiply(new T.Matrix4().makeRotationZ(t)).multiply(new T.Matrix4().makeScale(.07, l, .07)).multiply(new T.Matrix4().makeTranslation(0, .5, 0)), c); M.add(ico, new T.Matrix4().makeTranslation(x, y + .5, z).multiply(new T.Matrix4().makeRotationY(a)).multiply(new T.Matrix4().makeRotationZ(t)).multiply(new T.Matrix4().makeTranslation(0, l, 0)).multiply(new T.Matrix4().makeScale(.105, .105, .105)), c); } };
    coral(0, -.1, 1.9, '#ff6b6b'); coral(-.75, .35, 1.1, '#ffb03a'); coral(.75, .3, 1.2, '#b57bff'); for (let i = 0; i < 6; i++) M.at(GEO_FAR[['clownfish', 'jelly', 'starfish'][i % 3]], Math.cos(i * 1.05 + .5) * .95, y + .5, Math.sin(i * 1.05 + .5) * .95, null, i % 2 ? .4 : -.4, 1.5);
    for (let i = 0; i < 26; i++) G.at(speck, (rnd0(i + 5) * 2 - 1) * 8.4, y + FH - .5 - rnd0(i + 45) * .9, (rnd0(i + 85) * 2 - 1) * 8, ['#d9f4ff', '#bfeaff'][i % 2], 0, .05 + rnd0(i + 9) * .09); });
  onFloor(8, (M, y) => { planter(M, y, ['pink']); const cand = (x, z, h, r, ry) => { M.at(cyl, x, y + .5 + h / 2, z, '#ffffff', 0, V(.045, h, .045)); M.at(GEO_FAR.candy, x, y + .5 + h - 2.1 * r / .3 * .25, z, null, ry, r / .165); }; // giant lollipops
    cand(0, -.2, 2.1, .52, 0); cand(-.8, .25, 1.4, .36, -.5); cand(.8, .25, 1.55, .38, .5); for (let i = 0; i < 7; i++) M.at(GEO_FAR[['cupcake', 'icecream', 'popcorn', 'donut'][i % 4]], Math.cos(i * .9 + .3) * 1.02, y + .5, Math.sin(i * .9 + .3) * 1.02, null, 0, 1.45);
    for (let i = 0; i < 40; i++) G.at(speck, (rnd0(i + 15) * 2 - 1) * 8.4, y + FH - .45 - rnd0(i + 55) * .5, (rnd0(i + 95) * 2 - 1) * 8, ['#ff8fc4', '#ffe23d', '#7fd8ff', '#9ee8a5', '#c9a2ff'][i % 5], 0, .06); });
  onFloor(9, (M, y) => { planter(M, y, ['pink', 'pink']); const ring = (r, k, c) => M.add(new T.TorusGeometry(1, .13, 6, 36), new T.Matrix4().makeTranslation(0, y + 1.95, 0).multiply(new T.Matrix4().makeRotationX(Math.PI / 2 + .3)).multiply(new T.Matrix4().makeRotationY(.25)).multiply(new T.Matrix4().makeScale(r, r, k)), c), orb = new T.SphereGeometry(1, 22, 14); // a big planet with rings
    M.at(orb, 0, y + 1.95, 0, '#ffb45f', 0, .62); for (const [d, r, c] of [[.27, .565, '#ffd899'], [.02, .628, '#ea8a45'], [-.26, .57, '#ffd899']]) M.at(new T.TorusGeometry(1, .06, 6, 28).rotateX(Math.PI / 2), 0, y + 1.95 + d, 0, c, 0, V(r * .965, .9, r * .965)); ring(.92, .1, '#fff0c9'); ring(1.12, .08, '#c79bff'); M.at(cyl, 0, y + .9, 0, '#d9d5ff', 0, V(.05, .9, .05));
    for (let i = 0; i < 6; i++) M.at(GEO_FAR[['rocket', 'ufo', 'sun'][i % 3]], Math.cos(i * 1.05 + .5) * 1.02, y + .5, Math.sin(i * 1.05 + .5) * 1.02, null, 0, 1.4);
    for (let i = 0; i < 70; i++) G.at(speck, (rnd0(i + 25) * 2 - 1) * 8.8, y + FH - .4 - rnd0(i + 65) * .9, (rnd0(i + 105) * 2 - 1) * 8.4, ['#ffffff', '#fff3a8', '#bfe0ff'][i % 3], 0, .025 + rnd0(i + 9) * .05); });

  // floor signs
  FLOOR_NAMES.slice(1).map((n, f) => [`Floor ${f + 1} · ${n}`, f]).forEach(([t, f]) => { const s = sign(t, 4.4, .6, '#ffffff', DEEP); s.position.set(0, f * FH + 3.35, f ? 3 : 5); tag(s, f); });
  const hang = (t, x, y, z, ry, bg) => { const s = sign(t, 2.2, .5, bg, '#ffffff'); s.position.set(x, y, z); s.rotation.y = ry; scene.add(s); return s; };
  hang('Cashier', 9, 3, 5.2, -Math.PI / 2, '#c2255c'); hang('Workbench', 8.2, 2.75, -4, 0, '#b9773f'); hang('Customers', -6.5, 3.05, 8.2, 0, '#2f7fc4');
  hang('Backyard', 0, 3.1, -9.66, 0, '#3f7f5f'); hang('Shop', 0, 3.1, -10.68, Math.PI, '#c2255c').children[0].removeFromParent(); // only readable from the garden
  flat(-6.5, .03, 8.2, 4.6, 1.6, '#9fd0f5');

  // locked gates at the bottom of each staircase
  const gates = {};
  for (let f = 2; f <= NF; f++) {
    const x = PLACES.gates[f][0], y = (f - 2) * FH, g = new T.Group(), mm = new Mesher();
    mm.box(0, 0, 0, .16, 1.5, .16, DEEP).box(-1.4, 0, 0, .14, 1.5, .14, DEEP).box(1.4, 0, 0, .14, 1.5, .14, DEEP); for (const h of [.35, .8, 1.25]) mm.box(0, h, 0, 2.9, .14, .1, '#ffffff');
    g.add(new T.Mesh(mm.build(), new T.MeshLambertMaterial({ vertexColors: true })));
    const s = sign(`Unlock floor ${f}`, 2.5, .8, '#ffd34d', '#4a2140', `$${FLOOR_COST[f].toLocaleString('en-US')}`); s.position.set(0, 1.95, .02); g.add(s); for (const o of g.children) tags.push([o, y]);
    g.position.set(x, y, 5.25); scene.add(g);
    gates[f] = { group: g, col: solid(x, 5.25, 3, .2, y, y + 4) };
  }

  // walls you can bump into
  const top = roof;
  solid(-7.1, 10, 10.2, .4, 0, top); solid(7.1, 10, 10.2, .4, 0, top); solid(0, 10, 4, .4, FH, top);
  solid(-7.1, -10, 10.2, .4, 0, top); solid(7.1, -10, 10.2, .4, 0, top); solid(0, -10, 4, .4, FH, top);
  solid(-12.1, 0, .4, 20.4, 0, top); solid(12.1, 0, .4, 20.4, 0, top);
  solid(0, 34.5, 80, 2, 0, 9); solid(-31.5, 21, 2, 28, 0, 9); circles.push([-26, 16, .4]); solid(31.5, 21, 2, 28, 0, 9); circles.push([27, 16, .4], [21, 32, .4]);
  for (const [x, w] of [[-14.5, 4.6], [14.5, 4.6]]) { solid(x, 10, w, 1, 0, 9); M.box(x, 0, 10, w, 1.6, 1, '#4c9a4a'); M.box(x, 1.6, 10, w - .2, .2, .8, '#6cc05a'); } // short, so there's room for the street doors on both sides

  // --- backyard ---
  const Y = new Mesher(), box = (...a) => Y.box(...a), put = (...a) => Y.at(...a), rnd = i => { const q = Math.sin(i * 91.7) * 43758.5; return q - Math.floor(q); };
  const disc = new T.CylinderGeometry(1, 1, 1, 20), post = (x, y, z, r, h, c) => put(cyl, x, y + h / 2, z, c, 0, V(r, h, r)), slab = (x, y, z, rx, rz, c, h = .02) => put(disc, x, y, z, c, 0, V(rx, h, rz));
  const midZ = (YARD.far - 10) / 2, depth = -YARD.far - 10;
  put(plane, 0, .004, midZ, '#7cc557', 0, V(YARD.x * 2, 1, depth));
  for (let i = 0; i < 46; i++) { const x = (rnd(i) * 2 - 1) * (YARD.x - 5), z = -19 - rnd(i + 60) * (depth - 14); slab(x, .006 + i * .0004, z, 2 + rnd(i + 9) * 3, 1.6 + rnd(i + 30) * 2.4, i % 2 ? '#86cf60' : '#72bb4f', .004); }
  const blade = new T.BufferGeometry(); blade.setAttribute('position', new T.BufferAttribute(new Float32Array([-.03, -.15, 0, .03, -.15, 0, .01, .17, 0, .03, -.15, .01, -.03, -.15, .01, .01, .17, .01]), 3)); blade.setAttribute('normal', new T.BufferAttribute(new Float32Array(Array(6).fill([0, 1, 0]).flat()), 3)); // tufts of grass
  for (let i = 0; i < 900; i++) { const x = (rnd(i + 200) * 2 - 1) * (YARD.x - 1), z = -16 - rnd(i + 900) * (depth - 8); if (Math.hypot(x - POND[0], z - POND[1]) < 6.6 || Math.abs(x - pathX(z)) < 1.2) continue; for (let k = 0; k < 3; k++) put(blade, x + (k - 1) * .07, .11 + (k % 2) * .03, z + rnd(i + k) * .1, ['#5fae42', '#69b94a', '#4f9d3a'][k], i, V(1, .8 + rnd(i * 3 + k) * .5, 1)); }
  for (let i = 0; i < 46; i++) { const z = -15.2 - i * .95; if (Math.abs(z + 30) < 2.2 && Math.abs(pathX(z)) < 1.6) continue; slab(pathX(z), .03, z, .62 + rnd(i) * .14, .42 + rnd(i + 5) * .08, i % 2 ? '#e4d9c6' : '#d6c8b2', .05); }
  // wooden deck with string lights and a table
  for (let i = 0; i < 16; i++) box(0, 0, -10.45 - i * .28, 17, .05, .265, i % 2 ? '#c99561' : '#d3a06b');
  for (const x of [-8.2, 8.2]) { post(x, 0, -14.6, .07, 3.1, '#8a5a3b'); circles.push([x, -14.6, .15]); }
  for (let i = 0; i <= 24; i++) { const t = i / 24, x = -8.2 + t * 16.4, y = 3 - Math.sin(t * Math.PI * 3) ** 2 * .45; G.at(ico, x, y, -14.6, ['#ffe58a', '#ffb3cf', '#a9e4ff'][i % 3], 0, .085); if (i < 24) { const y2 = 3 - Math.sin((i + 1) / 24 * Math.PI * 3) ** 2 * .45, dx = 16.4 / 24, dy = y2 - y, m = new T.Matrix4().makeRotationZ(Math.atan2(dy, dx)); m.multiply(new T.Matrix4().makeScale(Math.hypot(dx, dy), .015, .015)).setPosition(x + dx / 2, (y + y2) / 2 + .08, -14.6); Y.add(new T.BoxGeometry(1, 1, 1), m, '#5a4636'); } }
  post(-5.6, 0, -12.6, .09, .8, '#8a5a3b'); slab(-5.6, .82, -12.6, .85, .85, '#fff4ee', .06); circles.push([-5.6, -12.6, .85]); for (const s of [-1, 1]) { post(-5.6 + s * 1.35, 0, -12.6, .3, .48, '#e8638f'); }
  // flower stall, signpost, and the farm over the fence
  prop(Y, 'stall', 12, -13.6, Math.PI / 2); circles.push([11, -13.6, 1], [13, -13.6, 1]);
  for (let i = 0; i < 14; i++) put(GEO_FAR[['daffodil', 'gerbera', 'hydrangea', 'lily', 'anemone', 'marigold', 'iris'][i % 7]], 10.9 + (i % 7) * .37, 1, -13.42 - Math.floor(i / 7) * .36, null, i, 1);
  box(12, .72, -13.6, 2.7, .28, .8, '#e2b07a'); box(12, 1, -13.6, 2.58, .015, .68, '#6b4630');
  prop(Y, 'signpost', 4.4, -15.4); circles.push([4.4, -15.4, .2]); [['Pond', 1.9, -.05], ['Picnic', 1.4, .05], ['Gallery', 2.38, .02]].forEach(([t, y, x]) => { const s = sign(t, .8, .26, '#e98a63', '#fffaf0'); s.position.set(4.4 + x, y, -15.26); scene.add(s); });
  /* the barn is in f-farm.js */ /* the windmill is in f-choco.js */
  // fence and hedges
  const pick = (x, z, along) => { box(x, 0, z, along ? .34 : .08, 1.2, along ? .08 : .34, '#ffffff'); };
  for (let x = -YARD.x; x <= YARD.x; x += .75) if (![MILL.gate, BAKERY.gate, CAFE.gate].some(([a, b]) => x > a - .1 && x < b + .1)) pick(x, YARD.far, true);
  const { door, x0: gx } = GREENHOUSE, within = ([a, b], q) => q > a - .1 && q < b + .1, { gate } = FARM, back = [...BAKERY.gate, ...CAFE.gate, ...MILL.gate]; // the ways into the greenhouse, the farm, the bakery, the café and the windmill
  for (let z = YARD.far; z <= -11.2; z += .75) { if (!within(door, z)) pick(-YARD.x, z); if (!within(gate, z)) pick(YARD.x, z); }
  for (const h of [.35, .85]) { for (const [a, b] of [[-YARD.x, back[0]], [back[1], back[2]], [back[3], back[4]], [back[5], YARD.x]]) box((a + b) / 2, h, YARD.far + .06, b - a, .12, .06, '#f1e6e9'); for (const [a, b] of [[midZ - depth / 2, gate[0]], [gate[1], midZ + depth / 2]]) box(YARD.x - .06, h, (a + b) / 2, .06, .12, b - a, '#f1e6e9'); for (const [a, b] of [[midZ - depth / 2, door[0]], [door[1], midZ + depth / 2]]) box(.06 - YARD.x, h, (a + b) / 2, .06, .12, b - a, '#f1e6e9'); }
  for (const [x, w] of [[-28.2, 4.2], [-16.68, 8.76], [16.68, 8.76], [28.2, 4.2]]) { box(x, 0, -10.8, w, 1.7, .8, '#4c9a4a'); box(x, 1.7, -10.8, w - .2, .2, .6, '#6cc05a'); solid(x, -10.8, w, .8, 0, 9); } // with a gap for each building
  for (const [a, b] of [[midZ - depth / 2 - 1, gate[0]], [gate[1], midZ + depth / 2 + 1]]) solid(YARD.x + .2, (a + b) / 2, .8, b - a, 0, 9); for (const [a, b] of [[midZ - depth / 2 - 1, door[0]], [door[1], midZ + depth / 2 + 1]]) solid(-YARD.x - .2, (a + b) / 2, .8, b - a, 0, 9);
  // stepping stones from the path to the greenhouse
  for (let i = 0; i < 24; i++) { const t = i / 23, x = -1.6 - t * 27.6, z = -19 - Math.sin(t * 1.57) * 2.6 - t * t * 4.4; if (!SPOTS.some(s => Math.hypot(s.x - x, s.z - z) < .75)) slab(x, .03, z, .5 + rnd(i) * .12, .44 + rnd(i + 5) * .1, i % 2 ? '#e6dfd4' : '#d9d1c4', .05); }
  for (const [a, b] of [[-YARD.x - 1, back[0]], [back[1], back[2]], [back[3], back[4]], [back[5], YARD.x + 1]]) solid((a + b) / 2, YARD.far - .2, b - a, .8, 0, 9);
  // stepping stones to the farm and to the windmill
  const stone = (x, z, i) => { if (!SPOTS.some(s => Math.hypot(s.x - x, s.z - z) < .75)) slab(x, .03, z, .5 + rnd(i) * .12, .44 + rnd(i + 5) * .1, i % 2 ? '#e6dfd4' : '#d9d1c4', .05); };
  for (let i = 0; i < 24; i++) { const t = i / 23; stone(pathX(-36) + 1.6 + t * (27.6 - pathX(-36)), -36.5 + t * 2.5 + Math.sin(t * 6.3) * .6, i); } for (let i = 0; i < 17; i++) { const t = i / 16; stone(-5.2 - t * 14.8, -61.6 - t * 7.9 + Math.sin(t * 3.14) * 1.2, i + 60); stone(5.2 + t * 10.8, -61 - t * 8.6 + Math.sin(t * 3.14) * 1.6, i + 40); }
  for (let i = 0; i < 5; i++) stone(-.3 - i * .17, -65.2 - i * 1.15, i + 80); // from the garden house to the café
  // trees inside and all around
  TREES.forEach(([x, z, s], i) => { tree(x, z, s, i % 3 === 1 ? 'pink' : i % 3 ? 'fresh' : 'green'); circles.push([x, z, .32 * s]); });
  for (let i = 0; i < 26; i++) { if (i > 7 && i < 13 || i > 14 && i < 21 || i > 20 && i < 24) continue; /* room for the farm, the bakery, the café and the windmill */ const a = i < 8 ? [(i < 4 ? gx - 5 : -35) - rnd(i) * 4, -14 - i * 8] : i < 16 ? [35 + rnd(i) * 4, -14 - (i - 8) * 8] : [-34 + (i - 16) * 7.5, -76 - rnd(i) * 4]; tree(a[0], a[1], 1.3 + rnd(i + 3) * .5, i % 5 ? 'greenFar' : 'pinkFar'); }
  { // tyre swing on the big tree
    const [x, z] = TREES[0]; box(x - 1.7, 3.5, z + .9, 3.4, .16, .16, '#8a5a3b', .5); for (const s of [-.35, .35]) box(x - 2.7 + s, .75, z + 1.45, .03, 2.8, .03, '#e9d7b5'); box(x - 2.7, .7, z + 1.45, .95, .08, .4, '#e8638f'); }
  // pond with lily pads
  { const [x, z, r] = POND; slab(x, .02, z, r, r * .9, '#d8cba9', .05); slab(x, .04, z, r * .93, r * .83, '#58b8e8', .04); slab(x + .6, .063, z - .4, r * .6, r * .5, '#7bcdf3', .005); circles.push([x, z, r * .9]);
    for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283, q = r * (.97 + rnd(i) * .08); put(ico, x + Math.cos(a) * q, .08, z + Math.sin(a) * q * .9, ['#b9bec7', '#cfd4db', '#a6acb6'][i % 3], i, V(.3 + rnd(i + 4) * .25, .22, .28)); }
    [[-2, 1.5], [1.8, 2.2], [2.6, -1.8], [-2.8, -1.6], [.2, -.2]].forEach(([a, b], i) => { slab(x + a, .085, z + b, .55, .5, '#4c9a4a', .02); if (i % 2 === 0) { put(ico, x + a, .2, z + b, '#ff9cc4', 0, V(.2, .12, .2)); put(ico, x + a, .26, z + b, '#ffe27a', 0, .07); } });
    for (let i = 0; i < 9; i++) { post(x - r * .8 + rnd(i) * 1.4, 0, z - r * .6 + rnd(i + 8) * 1.2, .025, 1.3 + rnd(i) * .5, '#5b9b48'); post(x - r * .8 + rnd(i) * 1.4, 1.2 + rnd(i) * .5, z - r * .6 + rnd(i + 8) * 1.2, .06, .3, '#8a5a3b'); } }
  // fountain
  { const [x, z, r] = FOUNTAIN; slab(x, .25, z, r, r, '#d8dee6', .5); slab(x, .51, z, r * .86, r * .86, '#6cc7f2', .02); post(x, .4, z, .16, 1.1, '#d8dee6'); slab(x, 1.5, z, .58, .58, '#d8dee6', .12); slab(x, 1.57, z, .48, .48, '#8fd8f8', .02); G.at(ico, x, 1.78, z, '#d6f3ff', 0, V(.14, .32, .14)); circles.push([x, z, r]); }
  // gazebo
  { const [x, z] = GAZEBO; slab(x, .06, z, 3.6, 3.6, '#f1e6e9', .12); slab(x, .125, z, 3.3, 3.3, '#d3a06b', .02);
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + Math.PI / 8, px = x + Math.cos(a) * 3.2, pz = z + Math.sin(a) * 3.2; post(px, 0, pz, .1, 2.9, '#ffffff'); circles.push([px, pz, .16]); bush(Y, px, 2.9, pz, .36, i % 2 ? 'pink' : 'green', i); }
    put(new T.ConeGeometry(4, 1.6, 8), x, 3.7, z, '#e8638f'); put(ico, x, 4.6, z, '#ffd34d', 0, .22); post(x, .1, z, .3, .5, '#ffffff'); slab(x, .65, z, .75, .75, '#ffffff', .07); circles.push([x, z, .75]); }
  // picnic blanket and beehives
  { const [x, z] = BLANKET; for (let i = 0; i < 6; i++) for (let k = 0; k < 6; k++) box(x - 1.5 + i * .6, .01, z - 1.5 + k * .6, .6, .02, .6, (i + k) % 2 ? '#ffffff' : '#ee5a6f'); box(x + .5, .03, z - .3, .8, .4, .5, '#c98d5c'); box(x + .5, .43, z - .3, .84, .06, .54, '#a86f42'); put(ico, x - .5, .13, z + .4, '#e8323f', 0, .12); put(ico, x - .75, .12, z + .25, '#ffd34d', 0, .11); circles.push([x + .5, z - .3, .5]); }
  { const [x, z] = HIVES; for (const s of [-.8, .8]) { box(x + s, 0, z, .7, .35, .6, '#8a5a3b'); box(x + s, .35, z, .8, .9, .7, s > 0 ? '#ffe08a' : '#a9d6e5'); box(x + s, 1.25, z, .92, .1, .82, '#ffffff'); box(x + s, .5, z + .36, .3, .06, .02, '#4a2140'); } circles.push([x, z, 1.3]); }
  const woods = [], leafMat = seasonal(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), true), tm = new T.Matrix4();
  for (const kind in trees) {
    // One mesh for each part of the garden: trees behind you aren't drawn, and far ones are simpler (see woods in update).
    const far = kind.endsWith('Far'), geos = [far ? .35 : 1, .35].map(d => treeGeo(kind.replace('Far', ''), d)), parts = {};
    trees[kind].forEach((t, i) => (parts[Math.floor(t[0] / 24) + ',' + Math.floor(t[1] / 24)] ??= []).push([...t, i]));
    for (const list of Object.values(parts)) {
      const m = new T.InstancedMesh(geos[0], leafMat, list.length); list.forEach(([x, z, s, i], k) => m.setMatrixAt(k, tm.makeRotationY(i * 2.1).scale(V(s, s * (.94 + (i % 3) * .06), s)).setPosition(x, 0, z)));
      m.castShadow = !far; scene.add(m); if (!far) woods.push({ m, geos, list });
    }
  }
  const yardMesh = inPieces(Y.build(), seasonal(new T.MeshLambertMaterial({ vertexColors: true })), 20, true); scene.add(yardMesh);

  const mat = seasonal(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide, shadowSide: T.BackSide }));
  const lowMesh = inPieces(low.build(), mat, 12, true); scene.add(lowMesh);
  const floors = storeys.map((m, f) => { const o = f ? new T.Mesh(m.build(), mat) : inPieces(m.build(), mat, 30, true); o.castShadow = o.receiveShadow = true; scene.add(o); return o; });
  const lamps = inPieces(G.build(), new T.MeshBasicMaterial({ vertexColors: true, fog: false }), 24), clouds = new T.Mesh(fluff.build(), new T.MeshBasicMaterial({ vertexColors: true, fog: false })); scene.add(lamps, clouds);

  const glass = new Mesher(); for (const q of panes) glass.box(...q, '#cdeeff');
  for (let f = 0; f < NF; f++) for (const s of [-1, 1]) for (let k = 0; k < 6; k++) { if ((f === 0 && (k === 2 || k === 3)) || (s < 0 && k === 5)) continue; glass.box(-10 + k * 4, f * FH + .85, 10 * s, 3.7, 2.8, .03, '#cdeeff'); }
  scene.add(new T.Mesh(glass.build(), new T.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: .22, depthWrite: false })));

  // mirror
  const frame = new Mesher().box(-11.86, .1, -7, .1, 3, 2.5, '#f2ab0c'); scene.add(new T.Mesh(frame.build(), mat));
  const mirror = new T.Reflector(new T.PlaneGeometry(2.2, 2.7), { textureWidth: 384, textureHeight: 470, color: 0xe9eef2, multisample: 0 });
  mirror.position.set(-11.79, 1.6, -7); mirror.rotation.y = Math.PI / 2; mirror.camera?.layers.enable(1); scene.add(mirror);
  const dull = new T.Mesh(new T.PlaneGeometry(2.2, 2.7), new T.MeshBasicMaterial({ color: '#c7dbe6' })); dull.position.copy(mirror.position); dull.rotation.copy(mirror.rotation); scene.add(dull);

  // Trees further than 26 m away get a simpler crown. near = all of them in full, for when the shadows are made.
  const thin = (x, z, near) => { for (const w of woods) { const g = w.geos[near || w.list.some(q => Math.hypot(q[0] - x, q[1] - z) < 26) ? 0 : 1]; if (w.m.geometry !== g) w.m.geometry = g; } };

  return { thin, tags, lamps, clouds, gates, mirror, dull, low: lowMesh, floors, middles, yard: yardMesh };
}
