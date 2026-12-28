// Builds every flower as a small mesh from petals, blobs and stems.
import * as T from '../vendor/three.js';
import { Mesher, col } from './mesher.js';
import { FLOWERS, PAPERS } from './data.js';

const D = Math.PI / 180;
const profiles = {
  round: t => Math.sin(Math.PI * Math.min(1, 0.12 + t * 0.86)) ** 0.6,
  point: t => Math.sin(Math.PI * Math.min(1, 0.1 + t * 0.9)) ** 0.9,
  strap: t => t < 0.75 ? 0.55 + t * 0.6 : 1 - (t - 0.75) * 2.4,
  fan: t => 0.25 + 0.75 * t
};

// One petal growing along +x, curling upwards. Angles are in degrees above flat.
function petal({ len, wid, tilt = 20, bend = 0, cup = 0.2, shape = 'round', c0, c1, seg = 4 }) {
  const P = [], C = [], I = [], a = col(c0), b = col(c1 || c0), w = profiles[shape];
  let x = 0, y = 0;
  for (let i = 0; i <= seg; i++) {
    const t = i / seg, ang = (tilt + bend * t) * D, hw = wid * w(t) / 2;
    if (i) { x += Math.cos(ang) * len / seg; y += Math.sin(ang) * len / seg; }
    for (const s of [-1, 0, 1]) {
      const up = Math.abs(s) * cup * hw;
      P.push(x - Math.sin(ang) * up, y + Math.cos(ang) * up, s * hw);
      C.push(a.r + (b.r - a.r) * t, a.g + (b.g - a.g) * t, a.b + (b.b - a.b) * t);
    }
    if (i) { const k = i * 3; for (const j of [0, 1]) I.push(k + j - 3, k + j - 2, k + j, k + j, k + j - 2, k + j + 1); }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3));
  g.setAttribute('color', new T.BufferAttribute(new Float32Array(C), 3));
  g.setIndex(I); g.computeVertexNormals();
  return g;
}

const ico = new T.IcosahedronGeometry(1, 1), icoLow = new T.IcosahedronGeometry(1, 0);
const stemGeo = new T.CylinderGeometry(0.011, 0.015, 1, 5, 1, true);
const M4 = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) =>
  new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz, 'YXZ')), new T.Vector3(sx, sy, sz));

class Head extends Mesher {
  constructor(base) { super(); this.base = base; }
  put(g, m, c) { return this.add(g, this.base.clone().multiply(m), c); }
  ring(n, o) {
    const g = petal(o);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + (o.off || 0), wob = o.wob ? Math.sin(i * 7.3) * o.wob : 0;
      this.put(g, M4(0, o.y || 0, 0, 0, a, wob).multiply(M4(o.r || 0, 0, 0)));
    }
    return this;
  }
  blob(x, y, z, r, c, sy = 1, low) { return this.put(low ? icoLow : ico, M4(x, y, z, 0, 0, 0, r, r * sy, r), c); }
  dots(n, r, y, size, c) {
    for (let i = 0; i < n; i++) { const a = i * 2.4, q = r * Math.sqrt((i + 0.5) / n); this.blob(Math.cos(a) * q, y - q * 0.25, Math.sin(a) * q, size, c, 1, 1); }
    return this;
  }
}

// layers of petals that open wider from the middle outwards (roses, peonies...)
function layers(h, rows) { rows.forEach((r, i) => h.ring(r.n, { off: i * 0.55, ...r })); }

const STEM = 0.5;
const face = 0.5; // how far flat flowers lean towards you
const RECIPES = {
  tulip: { make(h) { layers(h, [
    { n: 3, len: .2, wid: .15, tilt: 62, bend: 42, cup: .5, c0: '#f4b13c', c1: '#e8323f' },
    { n: 3, len: .21, wid: .16, tilt: 48, bend: 58, cup: .5, c0: '#f4b13c', c1: '#f64a50' }]); } },
  crocus: { stem: .3, make(h) { layers(h, [
    { n: 3, len: .19, wid: .1, tilt: 70, bend: 20, cup: .5, shape: 'point', c0: '#d9c2ff', c1: '#8a4fe0' },
    { n: 3, len: .19, wid: .11, tilt: 58, bend: 22, cup: .5, shape: 'point', c0: '#e6d6ff', c1: '#9b63ea' }]);
    h.blob(0, .1, 0, .025, '#ff9c1a', 3); } },
  poppy: { lean: face * .7, make(h) { layers(h, [
    { n: 3, len: .17, wid: .22, tilt: 20, bend: 35, cup: .25, shape: 'fan', c0: '#5b0d18', c1: '#ff3b2f' },
    { n: 3, len: .15, wid: .19, tilt: 38, bend: 30, cup: .25, shape: 'fan', c0: '#5b0d18', c1: '#f0261f', y: .01 }]);
    h.blob(0, .035, 0, .035, '#26331e').dots(10, .06, .045, .008, '#1b1622'); } },
  marigold: { make(h) { layers(h, [
    { n: 11, len: .12, wid: .07, tilt: 8, bend: 15, c0: '#e2590c', c1: '#ff9a1c' },
    { n: 9, len: .1, wid: .065, tilt: 32, bend: 15, y: .015, c0: '#e2590c', c1: '#ffa928' },
    { n: 6, len: .08, wid: .055, tilt: 58, bend: 15, y: .02, c0: '#e2590c', c1: '#ffb83a' }]); h.blob(0, .05, 0, .03, '#ffb53a'); } },
  bluebell: { spike: 1, make(h) {
    const g = new Head(M4(0, 0, 0)); g.ring(5, { len: .1, wid: .055, tilt: 62, bend: -45, cup: .4, shape: 'strap', c0: '#3c55d8', c1: '#86a2ff' });
    const bell = g.build();
    for (let i = 0; i < 9; i++) { const a = i * 2.4, y = -.02 + i * .034, r = .075 - i * .004; h.put(bell, M4(Math.cos(a) * r, y, Math.sin(a) * r, 0, -a, -2.3, 1 - i * .05)); } } },
  daffodil: { lean: face * 1.5, make(h) {
    h.ring(6, { len: .16, wid: .1, tilt: 6, bend: -6, shape: 'point', c0: '#ffe45c', c1: '#fff09a' });
    h.ring(8, { len: .12, wid: .06, tilt: 78, bend: -25, cup: .3, shape: 'fan', r: .025, c0: '#ff9d14', c1: '#ff7a0a' }); } },
  carnation: { make(h) { layers(h, [
    { n: 9, len: .13, wid: .1, tilt: 14, bend: 10, shape: 'fan', wob: .2, c0: '#e0407f', c1: '#ffa1c6' },
    { n: 8, len: .12, wid: .09, tilt: 38, bend: 10, shape: 'fan', wob: .2, c0: '#e0407f', c1: '#ff8db9' },
    { n: 6, len: .11, wid: .08, tilt: 65, bend: 10, shape: 'fan', wob: .15, c0: '#d8336f', c1: '#ff7dae' }]); h.blob(0, -.02, 0, .035, '#5d9b4e', 1.6); } },
  cosmos: { lean: face, make(h) { h.ring(8, { len: .18, wid: .105, tilt: 6, bend: 6, shape: 'fan', c0: '#c2347f', c1: '#ff8ec4' }); h.blob(0, .015, 0, .035, '#ffc928', .7); } },
  gerbera: { lean: face, make(h) { layers(h, [
    { n: 16, len: .19, wid: .055, tilt: 4, bend: 8, shape: 'strap', c0: '#ff5a1f', c1: '#ff8a3c' },
    { n: 13, len: .14, wid: .045, tilt: 16, bend: 8, y: .012, shape: 'strap', c0: '#ff6a22', c1: '#ffa254' }]);
    h.blob(0, .02, 0, .05, '#4b2417', .6).dots(12, .055, .05, .01, '#ffd24a'); } },
  sunflower: { lean: face * 1.3, stem: .62, thick: 1.6, make(h) { layers(h, [
    { n: 17, len: .15, wid: .065, r: .08, tilt: 4, bend: 10, shape: 'point', c0: '#f59d0a', c1: '#ffd21f' },
    { n: 15, len: .12, wid: .06, r: .08, tilt: 24, bend: 10, shape: 'point', c0: '#f59d0a', c1: '#ffdc3d' }]);
    h.blob(0, .005, 0, .105, '#4a2a14', .42).dots(26, .085, .05, .011, '#7d4a1d'); } },
  rose: { make(h) { layers(h, [
    { n: 5, len: .15, wid: .15, tilt: 18, bend: 40, cup: .3, c0: '#8e0f28', c1: '#f0364e' },
    { n: 5, len: .145, wid: .14, tilt: 42, bend: 45, cup: .4, c0: '#8e0f28', c1: '#dd2440' },
    { n: 4, len: .14, wid: .12, tilt: 62, bend: 45, cup: .5, c0: '#7a0c22', c1: '#cc1b37' },
    { n: 3, len: .13, wid: .09, tilt: 78, bend: 35, cup: .6, c0: '#6b0a1e', c1: '#b81430' }]); } },
  lavender: { spike: 1, make(h) { for (let i = 0; i < 26; i++) { const a = i * 2.4, y = i * .0115, r = .034 * (1 - i / 34); h.blob(Math.cos(a) * r, y, Math.sin(a) * r, .021, i % 3 ? '#8d62dd' : '#b592f5', 1.4, 1); } } },
  hyacinth: { spike: 1, thick: 1.5, stem: .34, make(h) {
    const g = new Head(M4(0, 0, 0)); g.ring(5, { len: .055, wid: .034, tilt: 35, bend: -45, seg: 2, shape: 'point', c0: '#ff5fa0', c1: '#ffb3d3' });
    const s = g.build();
    for (let i = 0; i < 30; i++) { const a = i * 2.4, y = i * .0095, r = .058 * (1 - i / 60); h.put(s, M4(Math.cos(a) * r, y, Math.sin(a) * r, 0, -a, -1.25 + i * .02)); }
    h.blob(0, .13, 0, .045, '#f0508f', 3.2); } },
  iris: { make(h) {
    h.ring(3, { len: .21, wid: .13, tilt: 38, bend: -115, cup: .2, c0: '#ffc629', c1: '#6a35d6' });
    h.ring(3, { len: .19, wid: .11, tilt: 60, bend: 55, cup: .4, off: 1.05, c0: '#a77cf5', c1: '#8350e6' }); } },
  anemone: { lean: face, make(h) { layers(h, [
    { n: 6, len: .16, wid: .13, tilt: 10, bend: 14, c0: '#d8ccf5', c1: '#ffffff' },
    { n: 5, len: .14, wid: .12, tilt: 20, bend: 14, y: .008, c0: '#c9b8f0', c1: '#fbf8ff' }]);
    h.blob(0, .03, 0, .038, '#1d1838', .8).dots(16, .075, .045, .009, '#2a2350'); } },
  mum: { lean: face * .5, make(h) { [[15, 4, .16], [14, 20, .15], [12, 38, .13], [9, 56, .11], [6, 74, .09]].forEach(([n, tilt, len], i) =>
    h.ring(n, { len, wid: .036, tilt, bend: 24, off: i * .3, y: i * .006, seg: 3, shape: 'strap', c0: '#e8a50c', c1: i > 2 ? '#ffe04d' : '#ffd02e' })); } },
  lily: { lean: face * 1.2, make(h) {
    h.ring(3, { len: .24, wid: .1, tilt: 48, bend: -70, cup: .3, shape: 'point', c0: '#b9dd8a', c1: '#ffffff' });
    h.ring(3, { len: .24, wid: .085, tilt: 44, bend: -70, cup: .3, shape: 'point', off: 1.05, c0: '#ffb6cf', c1: '#fff4f8' });
    for (let i = 0; i < 6; i++) { const a = i * 1.05 + .5; h.blob(Math.cos(a) * .05, .13, Math.sin(a) * .05, .014, '#c4501a', .7, 1); }
    h.blob(0, .07, 0, .008, '#bfe08f', 9, 1); } },
  ranunculus: { make(h) { [[8, 12, .15], [8, 32, .14], [7, 48, .125], [6, 62, .11], [5, 74, .095]].forEach(([n, tilt, len], i) =>
    h.ring(n, { len, wid: .11 - i * .012, tilt, bend: 45, cup: .4, off: i * .4, seg: 3, c0: '#ef6a35', c1: ['#ffb489', '#ffa676', '#ff9762', '#ff8850', '#f67a42'][i] }));
    h.blob(0, .05, 0, .028, '#7fae3f'); } },
  hydrangea: { thick: 1.4, make(h) {
    const cs = ['#5f8ff0', '#7da8ff', '#8f9bff', '#a9c6ff'];
    const fl = cs.map(c => new Head(M4(0, 0, 0)).ring(4, { len: .042, wid: .046, tilt: 14, bend: 0, seg: 2, c0: '#dfe8ff', c1: c }).build());
    h.blob(0, .06, 0, .125, '#5277cf', .8);
    for (let i = 0; i < 46; i++) { const t = (i + .5) / 46, ph = Math.acos(1 - 1.55 * t), a = i * 2.4;
      const n = new T.Vector3(Math.sin(ph) * Math.cos(a), Math.cos(ph), Math.sin(ph) * Math.sin(a));
      h.put(fl[i % 4], new T.Matrix4().compose(new T.Vector3(n.x * .14, .06 + n.y * .115, n.z * .14), new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), n), new T.Vector3(1, 1, 1))); } } },
  peony: { make(h) { layers(h, [
    { n: 8, len: .19, wid: .16, tilt: 8, bend: 45, cup: .3, c0: '#e8558f', c1: '#ffc2d8' },
    { n: 8, len: .17, wid: .14, tilt: 30, bend: 50, cup: .4, c0: '#e04a86', c1: '#ffa8c8' },
    { n: 7, len: .15, wid: .12, tilt: 50, bend: 50, cup: .4, wob: .15, c0: '#d63f7c', c1: '#ff92ba' },
    { n: 6, len: .13, wid: .1, tilt: 68, bend: 40, cup: .5, wob: .2, c0: '#cc3472', c1: '#ff80ae' }]); } },
  calla: { make(h) {
    const P = [], C = [], I = [], n = 12, a = col('#d9ecb4'), b = col('#ffffff');
    for (let j = 0; j <= 5; j++) for (let i = 0; i <= n; i++) {
      const t = j / 5, an = i / n * Math.PI * 2, tip = Math.max(0, Math.cos(an)), r = .014 + .09 * t ** 1.8 + tip ** 3 * .06 * t ** 4;
      P.push(Math.cos(an) * r, .2 * t + tip ** 2 * .06 * t ** 3 - (1 - tip) * .03 * t ** 4, Math.sin(an) * r);
      C.push(a.r + (b.r - a.r) * t, a.g + (b.g - a.g) * t, a.b + (b.b - a.b) * t);
      if (j && i) { const k = j * (n + 1) + i; I.push(k - n - 2, k - 1, k - n - 1, k - n - 1, k - 1, k); }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('color', new T.BufferAttribute(new Float32Array(C), 3));
    g.setIndex(I); g.computeVertexNormals(); h.put(g, M4(0, 0, 0, .25, -.8)); h.blob(0, .13, 0, .016, '#ffc21a', 5); } },
  dahlia: { lean: face * .5, make(h) { [[14, 2, .19], [13, 18, .175], [11, 36, .15], [9, 54, .125], [6, 72, .1]].forEach(([n, tilt, len], i) =>
    h.ring(n, { len, wid: .062, tilt, bend: 14, cup: .7, off: i * .25, y: i * .008, seg: 3, shape: 'point', c0: '#6d0b2c', c1: ['#ff6d7c', '#f24a62', '#e2334f', '#cc2243', '#b01438'][i] })); } },
  delphinium: { spike: 1, stem: .36, make(h) {
    const g = new Head(M4(0, 0, 0)).ring(5, { len: .058, wid: .05, tilt: 18, bend: 6, seg: 2, c0: '#ffffff', c1: '#3a62ee' }); const s = g.build();
    for (let i = 0; i < 20; i++) { const a = i * 2.4, k = 1 - i / 32, r = .05 * k; h.put(s, M4(Math.cos(a) * r, i * .02, Math.sin(a) * r, 0, -a, -1.2, k * 1.05)); }
    h.blob(0, .18, 0, .014, '#5d9b4e', 14); } },
  orchid: { lean: face * 1.9, make(h) {
    const one = new Head(M4(0, 0, 0));
    one.ring(3, { len: .13, wid: .085, tilt: 4, bend: 10, off: Math.PI / 2, shape: 'point', c0: '#ffffff', c1: '#d77cf0' });
    for (const s of [0, Math.PI]) one.put(petal({ len: .15, wid: .15, tilt: 8, bend: 8, c0: '#fbeaff', c1: '#c451e6' }), M4(0, .008, 0, 0, s + (s ? .25 : -.25) * -1));
    one.put(petal({ len: .08, wid: .07, tilt: 45, bend: -60, cup: .8, c0: '#ffcf2f', c1: '#8f1cab' }), M4(0, .012, 0, 0, -Math.PI / 2));
    one.blob(0, .025, .01, .016, '#fff3b0');
    const g = one.build(); h.put(g, M4(0, .06, 0, 0, 0, 0, 1)); h.put(g, M4(.1, .03, .17, .12, .2, -.1, .82)); h.put(g, M4(-.1, .02, -.14, -.1, -.2, .1, .72)); } },
  paradise: { thick: 1.7, make(h) {
    h.put(petal({ len: .3, wid: .07, tilt: 12, bend: 10, cup: 1.4, shape: 'point', c0: '#3f8d52', c1: '#d8434f' }), M4(-.05, 0, 0));
    [[70, .24], [88, .26], [106, .24], [124, .2], [52, .2]].forEach(([tilt, len], i) => h.put(petal({ len, wid: .06, tilt, bend: 6, cup: .5, shape: 'point', c0: '#ff6a00', c1: '#ffab1a' }), M4(0, .02, (i - 2) * .012, 0, (i - 2) * .12)));
    h.put(petal({ len: .24, wid: .045, tilt: 38, bend: 4, cup: .9, shape: 'point', c0: '#2636c9', c1: '#4a63ff' }), M4(0, .03, 0)); } },
  bluepoppy: { lean: face, make(h) { layers(h, [
    { n: 4, len: .2, wid: .22, tilt: 10, bend: 30, cup: .25, shape: 'fan', c0: '#5a49d8', c1: '#35b8ff' },
    { n: 4, len: .17, wid: .19, tilt: 26, bend: 30, cup: .25, shape: 'fan', off: .78, c0: '#5a49d8', c1: '#5fcbff' }]);
    h.blob(0, .04, 0, .026, '#a5d65a', 1.3).dots(18, .07, .055, .011, '#ffb91f'); } },
  lotus: { thick: 1.4, make(h) { [[9, 14, .22, '#ff9cc4'], [8, 36, .2, '#ffb3d1'], [7, 56, .175, '#ffc9de']].forEach(([n, tilt, len, c1], i) =>
    h.ring(n, { len, wid: .09, tilt, bend: 34, cup: .55, off: i * .4, shape: 'point', c0: '#fff6e8', c1 }));
    h.blob(0, .06, 0, .042, '#ffd640', .8).dots(9, .035, .1, .008, '#7f9c2f'); } },
  protea: { thick: 1.6, make(h) { [[12, 38, .21, '#ff6f9d'], [11, 54, .21, '#ff8fb1'], [10, 68, .2, '#ffb0c6']].forEach(([n, tilt, len, c1], i) =>
    h.ring(n, { len, wid: .056, tilt, bend: 24, cup: .5, off: i * .28, shape: 'point', c0: '#7c9b57', c1 }));
    h.blob(0, .09, 0, .066, '#fff0e6', 1.4).dots(16, .06, .185, .014, '#e8b8c8'); } },
  blackrose: { make(h) { layers(h, [
    { n: 5, len: .16, wid: .16, tilt: 18, bend: 40, cup: .3, c0: '#12060f', c1: '#4a1a3c' },
    { n: 5, len: .15, wid: .145, tilt: 42, bend: 45, cup: .4, c0: '#12060f', c1: '#3a1230' },
    { n: 4, len: .14, wid: .12, tilt: 62, bend: 45, cup: .5, c0: '#0d040b', c1: '#5b1c43' },
    { n: 3, len: .13, wid: .09, tilt: 78, bend: 35, cup: .6, c0: '#0d040b', c1: '#7a2456' }]); } },
  daisy: { lean: face * 1.1, make(h) { layers(h, [
    { n: 15, len: .17, wid: .06, r: .03, tilt: 3, bend: 10, shape: 'strap', c0: '#ffe9b8', c1: '#ffffff' },
    { n: 13, len: .15, wid: .055, r: .03, tilt: 14, bend: 10, y: .01, shape: 'strap', c0: '#fff2d0', c1: '#ffffff' }]);
    h.blob(0, .02, 0, .06, '#ffbe0b', .62).dots(18, .05, .06, .01, '#ffe066'); } }
};

function buildFlower(id) {
  const r = RECIPES[id], stem = r.stem || STEM, th = r.thick || 1;
  const h = new Head(M4(0, stem, 0, r.lean || 0));
  r.make(h);
  h.add(stemGeo, M4(0, stem / 2, 0, 0, 0, 0, th, stem, th), '#4d9148');
  const leaf = petal({ len: .24, wid: .07, tilt: 58, bend: -40, cup: .4, shape: 'point', c0: '#3f8440', c1: '#72bf5c' });
  h.add(leaf, M4(0, stem * .22, 0, 0, .6)); h.add(leaf, M4(0, stem * .38, 0, 0, 3.5, 0, .8));
  return h.build();
}
export const GEO = Object.fromEntries(FLOWERS.map(x => [x.id, buildFlower(x.id)]));

export const windTime = { value: 0 };
export const flowerMat = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
flowerMat.onBeforeCompile = s => { // planted flowers sway a little
  s.uniforms.uWind = windTime;
  s.vertexShader = 'uniform float uWind;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
  #ifdef USE_INSTANCING
    float sway = sin(uWind * 1.7 + instanceMatrix[3].x * 1.9 + instanceMatrix[3].z * 1.3) * 0.06 * position.y * position.y;
    transformed.x += sway; transformed.z += sway * 0.6;
  #endif`);
};

const cone = new T.CylinderGeometry(1, .22, 1, 14, 1, true);
const torus = new T.TorusGeometry(1, .22, 6, 14);
// A wrapped bouquet as one mesh. Its handle is at the origin, flowers point up.
export function bouquetGeo(items, paperId, wrapped = true) {
  const M = new Mesher(), n = items.length, spread = Math.min(.62, .16 + n * .035);
  items.forEach((x, i) => {
    const q = Math.sqrt((i + .3) / Math.max(1, n)) * spread, a = i * 2.4;
    const axis = new T.Vector3(Math.cos(a), 0, Math.sin(a));
    const m = new T.Matrix4().makeRotationAxis(axis, q); // lean outwards from the handle
    m.multiply(M4(0, .02 - q * .06, 0, 0, a * .3, 0, 1));
    M.add(GEO[x.id], m);
  });
  if (wrapped) {
    const p = PAPERS.find(x => x.id === paperId) || PAPERS[0], top = Math.tan(spread) * .42 + .08;
    M.add(cone, M4(0, .22, 0, 0, 0, 0, top, .46, top), p.color);
    M.add(cone, M4(0, .19, 0, 0, .3, 0, top * 1.07, .4, top * 1.07), '#ffffff');
    M.add(torus, M4(0, .06, 0, Math.PI / 2, 0, 0, top * .42), p.ribbon);
    const bow = petal({ len: .1, wid: .07, tilt: 20, bend: 40, c0: p.ribbon, c1: p.ribbon });
    for (const a of [-1.0, -2.14]) M.add(bow, M4(0, .06, top * .42, 0, a));
  }
  return M.build();
}

// Draws every flower once with the game's own renderer to make the menu pictures.
export function makeIcons(renderer, size = 128) {
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(27, 1, .1, 10), out = {};
  scene.add(new T.HemisphereLight('#ffffff', '#b9a5c9', 2.6));
  const sun = new T.DirectionalLight('#fff3df', 2); sun.position.set(1, 2, 2); scene.add(sun);
  const mesh = new T.Mesh(GEO.rose, flowerMat); scene.add(mesh);
  renderer.setPixelRatio(1); renderer.setSize(size, size, false); renderer.setClearColor(0, 0);
  for (const x of FLOWERS) {
    mesh.geometry = GEO[x.id];
    const r = RECIPES[x.id], y = (r.stem || STEM) + (r.spike ? .13 : .04), d = r.spike ? 1.05 : .95;
    cam.position.set(0, y + d * .55, d); cam.lookAt(0, y, 0);
    renderer.render(scene, cam);
    const c = document.createElement('canvas'); c.width = c.height = size;
    c.getContext('2d').drawImage(renderer.domElement, 0, 0);
    out[x.id] = c;
  }
  return out;
}
