// The street, the three-floor shop, the garden, and everything you can bump into.
import * as T from '../vendor/three.js';
import { Mesher } from './mesher.js';
import { FLOWERS, SPOTS_PER_BED, shopPrice, FLOOR_COST } from './data.js';

export const FH = 4.5; // floor height
export const colliders = []; // { x0,x1,y0,y1,z0,z1, on? }
const solid = (x, z, w, d, y0 = 0, y1 = 2.4, extra = {}) => {
  const c = { x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, y0, y1, ...extra };
  colliders.push(c); return c;
};
const inHole = (f, x, z) => z > -4 && z < 5 && (f === 1 ? x < -9 : x > 9);

// Height of the floor under (x, z) for someone whose feet are at y.
export function groundAt(x, z, y) {
  let h = 0; const top = y + 0.6;
  if (Math.abs(x) <= 12 && Math.abs(z) <= 10) {
    for (const f of [1, 2]) {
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
export function sign(text, w, h, bg = '#ffffff', fg = '#4a2140', sub) {
  const px = 128, c = textCanvas(w * px, h * px, (g, W, H) => {
    g.fillStyle = bg; g.beginPath(); g.roundRect(4, 4, W - 8, H - 8, H * .2); g.fill();
    g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
    let s = H * (sub ? .42 : .6); g.font = `600 ${s}px ${FONT}`;
    s *= Math.min(1, W * .88 / g.measureText(text).width); g.font = `600 ${s}px ${FONT}`;
    g.fillText(text, W / 2, H * (sub ? .36 : .53));
    if (sub) { g.font = `500 ${H * .25}px ${FONT}`; g.fillText(sub, W / 2, H * .74); }
  });
  const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: canvasTex(c), transparent: true }));
  const back = new T.Mesh(m.geometry, m.material); back.rotation.y = Math.PI; m.add(back); // readable from behind too
  return m;
}

// ---------- shop shelves ----------
const stand = (x, z, f) => ({ x, z, y: (f - 1) * FH, f });
const SPOT_LIST = [
  ...[4, 0, -4].flatMap(z => [stand(-6.9, z, 1), stand(-3.9, z, 1)]), ...[4, .8, -2.4, -5.6].map(z => stand(4.1, z, 1)),
  ...[2, 3].flatMap(f => [[-6, 5.5], [-2, 6.5], [2, 6.5], [6, 5.5], [-6, .5], [6, .5], [-6, -4.8], [-2, -6.2], [2, -6.2], [6, -4.8]].map(([x, z]) => stand(x, z, f)))
];
export const STANDS = FLOWERS.map((x, i) => {
  const s = { ...SPOT_LIST[i], id: x.id, slots: [] };
  for (let k = 0; k < 8; k++) s.slots.push({ x: s.x - .63 + (k % 4) * .42, y: s.y + .62, z: s.z + (k < 4 ? .24 : -.24), wait: 0 });
  return s;
});

// ---------- garden beds ----------
export const BEDS = [[-5.5, -16], [5.5, -16], [-5.5, -21.5], [5.5, -21.5], [-11, -16], [11, -16], [-5.5, -27], [5.5, -27], [-11, -21.5], [11, -21.5], [-11, -27], [11, -27]];
export const SPOTS = BEDS.flatMap(([x, z]) => Array.from({ length: SPOTS_PER_BED }, (_, k) => ({
  x: x + (k % 3 - 1) * 1.15 + ((k * 7) % 3 - 1) * .1, z: z + (k < 3 ? .65 : -.65), y: .22
})));

export const PLACES = {
  door: [0, 1.5, 9.5], back: [0, 1.5, -10.5], bench: [8.2, 1.3, -4], cashier: [9, 1.5, 5.2],
  board: [11.7, 1.7, .6], lift: [10, 1.5, -9.4], gate2: [-10.5, 1.2, 5.6], gate3: [10.5, FH + 1.2, 5.6], waitA: [-5.2, 0, 8.2], waitB: [-7.8, 0, 8.2]
};

export function buildWorld(scene) {
  const M = new Mesher(), G = new Mesher(); // G is unlit: lamps, clouds
  const ico = new T.IcosahedronGeometry(1, 1), cyl = new T.CylinderGeometry(1, 1, 1, 12);
  const V = (x, y, z) => new T.Vector3(x, y, z);
  const pole = (x, y, z, r, h, c, r2 = r) => M.at(cyl, x, y + h / 2, z, c, 0, V(r, h, r2));
  const plane = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const flat = (x, y, z, w, d, c) => M.at(plane, x, y, z, c, 0, V(w, 1, d));

  // --- ground and street ---
  flat(0, -.02, 0, 160, 160, '#8ccf63');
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
  house(-25, 4, 11, 8, 11, '#ffc9a8', '#c96f4a'); house(25, 4, 11, 10, 11, '#bfe0f0', '#4a7fa5');

  const tree = (x, z, s = 1, c = '#4fa84a') => {
    pole(x, 0, z, .22 * s, 2 * s, '#8a5a3b'); const d = '#3f8f45';
    M.at(ico, x, 2.9 * s, z, c, x, 1.35 * s); M.at(ico, x + .8 * s, 2.4 * s, z + .3 * s, d, z, .85 * s); M.at(ico, x - .7 * s, 2.5 * s, z - .4 * s, d, 1, .9 * s); M.at(ico, x + .1 * s, 3.8 * s, z, '#6cc05a', 2, .9 * s);
  };
  for (const x of [-15.5, 15.5]) { tree(x, 14.5, .9, '#ff9fc0'); }
  [[-26, 16], [27, 16], [-34, 31.5], [-12, 34], [9, 34], [21, 32]].forEach(([x, z]) => tree(x, z, 1.1));
  for (const x of [-8.5, 8.5]) { // street lamps and benches
    pole(x, 0, 17.2, .07, 3.4, '#3d4457'); G.at(ico, x, 3.6, 17.2, '#fff3c4', 0, .26);
    M.box(x, .42, 15.4, 2, .1, .5, '#b9773f'); M.box(x, .1, 15.4, 1.6, .34, .3, '#3d4457');
  }
  for (let i = 0; i < 9; i++) for (let k = 0; k < 4; k++) G.at(ico, -70 + i * 18 + k * 2.6, 34 + (i * 5) % 9 + (k % 2), -60 + (i * 37) % 120, '#ffffff', k, V(3.2 - Math.abs(k - 1.5), 1.3, 2));

  // --- the shop ---
  const WALL = '#fff4ee', TRIM = '#e8638f', DEEP = '#a83a66';
  const inner = ['#ffdfe8', '#d9f2e4', '#e6dcfa'], tiles = [['#fff7f0', '#f7d9dd'], ['#fbfff9', '#c9e8d2'], ['#fdf9ff', '#dac9f3']];
  for (let f = 0; f < 3; f++) {
    const y = f * FH;
    for (let x = -12; x < 12; x += 1.5) for (let z = -10; z < 10; z += 1) {
      if (f && inHole(f, x + .75, z + .5)) continue;
      flat(x + .75, y + (f ? .003 : .02), z + .5, 1.5, 1, tiles[f][(Math.floor(x / 1.5 + 100) + Math.floor(z / 2 + 100)) % 2]);
    }
    if (f) { // slab with a hole for the stairs
      const s = f === 1 ? 1 : -1, c = '#fffaf5';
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
      if (f === 0) { M.box(-2 - .1, 0, z, .3, 3.6, .5, DEEP); M.box(2.1, 0, z, .3, 3.6, .5, DEEP); M.box(0, 3.4, z, 4.4, .25, .5, DEEP); }
    }
    for (const [lx, lz] of [[-6, -5], [0, -5], [6, -5], [-6, 3], [6, 3]]) { pole(lx, y + FH - 1.05, lz, .015, .8, '#8b6b7c'); G.at(ico, lx, y + FH - 1.15, lz, '#fff2c9', 0, V(.3, .24, .3)); }
  }
  for (let i = 0; i < 26; i++) for (const s of [1, -1]) { // striped awnings
    const m = new T.Matrix4().makeRotationX(.5 * s); m.multiply(new T.Matrix4().makeScale(.95, .08, 1.7)).setPosition(-11.9 + i * .952, 3.75, 10.9 * s);
    M.add(new T.BoxGeometry(1, 1, 1), m, i % 2 ? '#ffffff' : TRIM);
  }
  M.box(0, 3 * FH, 0, 25, .4, 21, '#ffffff'); M.box(0, 3 * FH + .4, 0, 24, .15, 20, '#c9d6df');
  for (const s of [-1, 1]) { M.box(0, 3 * FH + .4, 10.3 * s, 25, .7, .3, TRIM); M.box(12.3 * s, 3 * FH + .4, 0, .3, .7, 20.6, TRIM); }
  M.box(0, 3 * FH + .4, 10.3, 13, 2.6, .5, DEEP);
  const big = sign('Bouquet Shop', 12, 2.2, '#fff4f7', '#c2255c'); big.position.set(0, 3 * FH + 1.7, 10.6); scene.add(big);
  for (const s of [-1, 1]) for (let k = 0; k < 6; k++) { // roses on the roof edge and window boxes
    if (k === 2 || k === 3) continue;
    M.box(-10 + k * 4, .02, 10 * s + .75 * s, 3, .5, .7, '#b9773f');
    for (let q = 0; q < 7; q++) M.at(ico, -11.2 + k * 4 + q * .4, .66 + (q % 2) * .1, (10.75 + (q % 3 - 1) * .12) * s, ['#5aa850', '#ff7fb0', '#ffd34d', '#ffffff'][q % 4], q, .24);
  }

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
  stairs(-10.5, 0, -9); stairs(10.5, FH, 9);

  // lift doors on each floor
  for (let f = 0; f < 3; f++) {
    const y = f * FH; M.box(10, y, -9.7, 2.6, 3.1, .5, '#d9b26a'); M.box(9.45, y + .05, -9.48, 1.05, 2.65, .14, '#c7d3de'); M.box(10.55, y + .05, -9.48, 1.05, 2.65, .14, '#b6c4d1');
    const s = sign(`Lift · Floor ${f + 1}`, 2, .42, '#4a2140', '#ffffff'); s.position.set(10, y + 2.92, -9.42); scene.add(s);
  }
  solid(10, -9.7, 2.6, .6, 0, 3 * FH);

  // shelves with their price tags
  STANDS.forEach((s, i) => {
    const wood = ['#d49a6a', '#c98d5c'][i % 2], soil = '#6b4630';
    M.box(s.x, s.y, s.z, 1.8, .16, 1.1, '#8a5a3b'); M.box(s.x, s.y + .16, s.z, 1.9, .5, 1.2, wood);
    for (const k of [-.5, 0, .5]) M.box(s.x + k * 1.2, s.y + .16, s.z, .05, .5, 1.24, '#f0c79b');
    M.box(s.x, s.y + .6, s.z, 1.74, .09, 1.04, soil); M.box(s.x, s.y + .62, s.z, 1.96, .06, 1.26, '#f0c79b');
    M.box(s.x, s.y + .625, s.z, 1.74, .075, 1.04, soil);
    solid(s.x, s.z, 1.9, 1.2, s.y + .1, s.y + 2.4);
  });
  for (let f = 1; f <= 3; f++) {
    const list = STANDS.filter(s => s.f === f), cw = 256, ch = 80;
    const c = textCanvas(cw, ch * list.length, g => list.forEach((s, i) => {
      const x = FLOWERS.find(q => q.id === s.id), y = i * ch;
      g.fillStyle = '#fffdf8'; g.fillRect(0, y, cw, ch); g.fillStyle = '#c2255c'; g.fillRect(168, y, 88, ch);
      g.textBaseline = 'middle'; g.fillStyle = '#4a2140'; let z = 34; g.font = `600 ${z}px ${FONT}`; z *= Math.min(1, 150 / g.measureText(x.name).width); g.font = `600 ${z}px ${FONT}`;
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
    scene.add(new T.Mesh(g, new T.MeshBasicMaterial({ map: canvasTex(c) })));
  }

  // cashier desk
  M.box(9, 0, 5.2, 1, 1, 4.4, TRIM); M.box(9, 1, 5.2, 1.2, .1, 4.6, '#ffffff'); for (let i = 0; i < 5; i++) M.box(8.48, .15, 3.6 + i * .8, .06, .7, .5, '#ffd6e2');
  M.box(9.05, 1.1, 4.2, .5, .32, .55, '#3d4457'); M.box(8.98, 1.42, 4.2, .12, .4, .5, '#2b3040'); M.box(8.91, 1.47, 4.2, .02, .3, .42, '#7ff0c0');
  solid(9, 5.2, 1.1, 4.5); solid(10.7, 7.5, 2.6, .2); solid(10.7, 3, 2.6, .2); M.box(10.7, 0, 7.5, 2.4, 1, .12, TRIM); M.box(10.7, 0, 3, 2.4, 1, .12, TRIM);
  // workbench
  M.box(8.2, .85, -4, 3, .12, 1.4, '#e9b67c'); M.box(8.2, .3, -4, 2.7, .08, 1.1, '#c98d5c');
  for (const a of [-1.35, 1.35]) for (const b of [-.55, .55]) M.box(8.2 + a, 0, -4 + b, .14, .86, .14, '#9c6a41');
  ['#ff8fb5', '#9ed9bf', '#ffe28a', '#9fd0f5'].forEach((c, i) => { const m = new T.Matrix4().makeRotationZ(Math.PI / 2); m.multiply(new T.Matrix4().makeScale(.07, .9, .07)).setPosition(9.1, 1.04 + (i > 1 ? .13 : 0), -4.4 + (i % 2) * .15); M.add(cyl, m, c); });
  solid(8.2, -4, 3, 1.4);
  // upgrades board
  M.box(11.85, .9, .6, .12, 1.9, 2.8, '#9c6a41');
  const ups = sign('Upgrades', 2.5, 1.6, '#3f7f5f', '#ffffff', 'Grow your shop'); ups.position.set(11.77, 1.85, .6); ups.rotation.y = -Math.PI / 2; scene.add(ups);
  // middle of floors 2 and 3
  const planter = (y, c) => { pole(0, y, 0, 1.7, .5, '#ffffff'); pole(0, y + .5, 0, 1.55, .04, '#6b4630'); solid(0, 0, 3, 3, y + .1, y + 2.4); for (let i = 0; i < 12; i++) M.at(ico, Math.cos(i * .524) * 1.25, y + .62, Math.sin(i * .524) * 1.25, c[i % c.length], i, .27); };
  planter(FH, ['#ff9fc0', '#5aa850', '#ffffff']); pole(0, FH + .5, 0, .13, 1.7, '#8a5a3b'); [[0, 2.7, 0, .8], [.6, 2.4, .2, .5], [-.5, 2.5, -.3, .55]].forEach(([x, y, z, r], i) => M.at(ico, x, FH + y, z, ['#ffb3d1', '#ff9fc0', '#ffc9de'][i], i, r));
  planter(2 * FH, ['#ffd34d', '#ffffff', '#5aa850']);

  // floor signs
  [['Floor 1 · Everyday flowers', 0], ['Floor 2 · Garden favourites', 1], ['Floor 3 · Rare flowers', 2]].forEach(([t, f]) => { const s = sign(t, 4.4, .6, '#ffffff', DEEP); s.position.set(0, f * FH + 3.35, f ? 3 : 5); scene.add(s); });
  const hang = (t, x, y, z, ry, bg) => { const s = sign(t, 2.2, .5, bg, '#ffffff'); s.position.set(x, y, z); s.rotation.y = ry; scene.add(s); };
  hang('Cashier', 9, 3, 5.2, -Math.PI / 2, '#c2255c'); hang('Workbench', 8.2, 2.75, -4, 0, '#b9773f'); hang('Customers', -6.5, 3.05, 8.2, 0, '#2f7fc4');
  hang('Garden', 0, 3.1, -9.7, 0, '#3f7f5f'); hang('Shop', 0, 3.1, -10.45, Math.PI, '#c2255c');
  flat(-6.5, .03, 8.2, 4.6, 1.6, '#9fd0f5');

  // locked gates at the bottom of each staircase
  const gates = {};
  for (const [f, x] of [[2, -10.5], [3, 10.5]]) {
    const y = (f - 2) * FH, g = new T.Group(), mm = new Mesher();
    mm.box(0, 0, 0, .16, 1.5, .16, DEEP).box(-1.4, 0, 0, .14, 1.5, .14, DEEP).box(1.4, 0, 0, .14, 1.5, .14, DEEP); for (const h of [.35, .8, 1.25]) mm.box(0, h, 0, 2.9, .14, .1, '#ffffff');
    g.add(new T.Mesh(mm.build(), new T.MeshLambertMaterial({ vertexColors: true })));
    const s = sign(`Unlock floor ${f}`, 2.5, .8, '#ffd34d', '#4a2140', `$${FLOOR_COST[f].toLocaleString('en-US')}`); s.position.set(0, 1.95, .02); g.add(s);
    g.position.set(x, y, 5.25); scene.add(g);
    gates[f] = { group: g, col: solid(x, 5.25, 3, .2, y, y + 4) };
  }

  // walls you can bump into
  const top = 3 * FH;
  solid(-7.1, 10, 10.2, .4, 0, top); solid(7.1, 10, 10.2, .4, 0, top); solid(0, 10, 4, .4, FH, top);
  solid(-7.1, -10, 10.2, .4, 0, top); solid(7.1, -10, 10.2, .4, 0, top); solid(0, -10, 4, .4, FH, top);
  solid(-12.1, 0, .4, 20.4, 0, top); solid(12.1, 0, .4, 20.4, 0, top);
  solid(0, 34.5, 80, 2, 0, 9); solid(-19.5, 21, 2, 28, 0, 9); solid(19.5, 21, 2, 28, 0, 9);
  for (const s of [-1, 1]) { solid(18.2 * s, 10, 12, 1, 0, 9); M.box(18.2 * s, 0, 10, 12, 1.6, 1, '#4c9a4a'); M.box(18.2 * s, 1.6, 10, 11.8, .2, .8, '#6cc05a'); }

  // --- garden ---
  flat(0, .005, -21.5, 29, 22, '#7cc557'); flat(0, .015, -20.6, 3, 21, '#eadbc0'); flat(0, .014, -18.75, 28, 1.6, '#eadbc0'); flat(0, .014, -24.25, 28, 1.6, '#eadbc0'); flat(0, .014, -12.3, 28, 2.6, '#eadbc0');
  const fence = (x, z, along) => { M.box(x, 0, z, along ? .3 : .09, 1.25, along ? .09 : .3, '#ffffff'); };
  for (let x = -14.5; x <= 14.5; x += .5) fence(x, -32.5, true);
  for (let z = -32.5; z <= -11; z += .5) { fence(-14.7, z); fence(14.7, z); }
  for (const h of [.35, .85]) { M.box(0, h, -32.45, 29.4, .12, .06, '#f1e6e9'); M.box(-14.65, h, -21.7, .06, .12, 21.6, '#f1e6e9'); M.box(14.65, h, -21.7, .06, .12, 21.6, '#f1e6e9'); }
  for (const s of [-1, 1]) { M.box(13.4 * s, 0, -10.8, 2.8, 1.6, .7, '#4c9a4a'); solid(13.6 * s, -10.8, 3, .7, 0, 9); solid(14.9 * s, -21, .6, 24, 0, 9); }
  solid(0, -32.7, 32, .6, 0, 9);
  [[-18, -14], [-19, -22], [-17, -30], [18, -16], [19, -25], [17, -33], [-9, -37], [0, -38], [9, -36]].forEach(([x, z], i) => tree(x, z, 1.2 + (i % 3) * .15, i % 3 ? '#4fa84a' : '#ffb3cf'));
  // fountain
  pole(0, 0, -21.5, 1.15, .5, '#d8dee6'); pole(0, .5, -21.5, 1, .02, '#6cc7f2'); pole(0, .4, -21.5, .16, 1.1, '#d8dee6'); pole(0, 1.45, -21.5, .55, .12, '#d8dee6'); pole(0, 1.57, -21.5, .46, .02, '#8fd8f8'); G.at(ico, 0, 1.75, -21.5, '#d6f3ff', 0, V(.14, .3, .14)); solid(0, -21.5, 2, 2, 0, 2.6);
  // little greenhouse shed at the end
  M.box(0, 0, -31, 5, .4, 1.6, '#b9773f'); for (let i = 0; i < 9; i++) M.at(ico, -2.1 + i * .52, .62, -31 + (i % 2) * .3, ['#5aa850', '#ffb3cf', '#ffffff'][i % 3], i, .34); solid(0, -31, 5, 1.6, 0, 2.6);

  const beds = BEDS.map(([x, z]) => {
    const b = new Mesher(); b.box(x, 0, z, 4.1, .2, 3, '#b9773f'); b.box(x, .14, z, 3.86, .09, 2.76, '#6b4630');
    for (const k of [-.9, 0, .9]) b.box(x, .2, z + k, 3.6, .05, .22, '#7d553c');
    const m = new T.Mesh(b.build(), new T.MeshLambertMaterial({ vertexColors: true })); m.receiveShadow = true; scene.add(m); return m;
  });

  const mat = new T.MeshLambertMaterial({ vertexColors: true });
  const main = new T.Mesh(M.build(), mat); main.castShadow = main.receiveShadow = true; scene.add(main);
  scene.add(new T.Mesh(G.build(), new T.MeshBasicMaterial({ vertexColors: true, fog: false })));

  const glass = new Mesher();
  for (let f = 0; f < 3; f++) for (const s of [-1, 1]) for (let k = 0; k < 6; k++) { if ((f === 0 && (k === 2 || k === 3)) || (s < 0 && k === 5)) continue; glass.box(-10 + k * 4, f * FH + .85, 10 * s, 3.7, 2.8, .03, '#cdeeff'); }
  scene.add(new T.Mesh(glass.build(), new T.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: .22, depthWrite: false })));

  // mirror
  const frame = new Mesher().box(-11.86, .1, -7, .1, 3, 2.5, '#f2ab0c'); scene.add(new T.Mesh(frame.build(), mat));
  const mirror = new T.Reflector(new T.PlaneGeometry(2.2, 2.7), { textureWidth: 384, textureHeight: 470, color: 0xe9eef2, multisample: 0 });
  mirror.position.set(-11.79, 1.6, -7); mirror.rotation.y = Math.PI / 2; mirror.camera?.layers.enable(1); scene.add(mirror);
  const dull = new T.Mesh(new T.PlaneGeometry(2.2, 2.7), new T.MeshBasicMaterial({ color: '#c7dbe6' })); dull.position.copy(mirror.position); dull.rotation.copy(mirror.rotation); scene.add(dull);

  return { beds, gates, mirror, dull, main };
}
