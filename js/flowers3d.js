// Builds every flower from curved, shaded petals. Each flower comes in two versions:
// GEO is the detailed one for close up, GEO_FAR is a light one for flowers further away.
import * as T from '../vendor/three.js';
import { Mesher, merge, col } from './mesher.js';
import { FLOWERS, PAPERS } from './data.js';

const D = Math.PI / 180;
let HI = true;
const mix = (a, b, t) => a + (b - a) * t;

// Petal outline: how wide it is at t (0 = base, 1 = tip). k is where it is widest, p how blunt the tip is.
const outline = (b, k, p, end = 0) => t => t < k ? b + (1 - b) * Math.sin(Math.PI / 2 * t / k) : end + (1 - end) * Math.max(0, 1 - ((t - k) / (1 - k)) ** p) ** (1 / p);
const SHAPES = {
  round: outline(.35, .62, 2), point: outline(.4, .42, 1.25), strap: outline(.5, .6, 2.6), drop: outline(.22, .7, 2.1),
  fan: outline(.18, .82, 2.4, .72), thin: outline(.6, .3, 1.15)
};

// One petal growing along +x and curling upwards. Angles are degrees above flat.
// notch dents the tip, ruf waves the edge, frill cuts it into little teeth, vein darkens the middle line, rim lightens the edge.
function petal({ len, wid, tilt = 20, bend = 0, cup = .25, shape = 'round', c0, c1, seg = 7, notch = 0, ruf = 0, frill = 0, vein = .12, rim = .16, ao = .3 }) {
  const n = HI ? seg : Math.min(seg, 3), across = HI && (wid >= .07 || frill) ? (frill ? 8 : ruf ? 6 : 4) : 2, W = across + 1;
  const P = [], C = [], I = [], a = col(c0), b = col(c1 || c0), w = SHAPES[shape];
  let x = 0, y = 0, last = 0;
  for (let i = 0; i <= n; i++) {
    const t = 1 - (1 - i / n) ** 1.35, ang = (tilt + bend * t) * D, hw = wid * w(t) / 2;
    x += Math.cos(ang) * len * (t - last); y += Math.sin(ang) * len * (t - last); last = t;
    for (let j = 0; j <= across; j++) {
      const s = j / across * 2 - 1, e = Math.abs(s);
      const up = cup * hw * s * s * 1.3 + (ruf ? ruf * wid * Math.sin(s * 4.4 + t * 2) * t * t : 0);
      const back = t ** 5 * len * (notch * (1 - e) + (j % 2 ? frill : 0) + (shape === 'fan' ? s ** 4 * .2 : 0));
      P.push(x - Math.sin(ang) * up - Math.cos(ang) * back, y + Math.cos(ang) * up - Math.sin(ang) * back, s * hw);
      const q = t * t * (3 - 2 * t), k = (1 - ao * (1 - Math.min(1, t * 2.4))) * (1 - vein * (1 - Math.min(1, e * 2.2)) * (1 - t * .6)), l = rim * e * e * t;
      C.push(mix(mix(a.r, b.r, q) * k, 1, l), mix(mix(a.g, b.g, q) * k, 1, l), mix(mix(a.b, b.b, q) * k, 1, l));
    }
    if (i) for (let j = 0; j < across; j++) { const o = i * W + j; I.push(o - W, o - W + 1, o, o, o - W + 1, o + 1); }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('color', new T.BufferAttribute(new Float32Array(C), 3));
  g.setIndex(I); g.computeVertexNormals();
  return g;
}

const ball = new T.SphereGeometry(1, 14, 10), ballFar = new T.SphereGeometry(1, 7, 5), bead = new T.SphereGeometry(1, 6, 4), beadFar = new T.SphereGeometry(1, 4, 2);
const M4 = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) =>
  new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz, 'YXZ')), new T.Vector3(sx, sy, sz));
const wob = i => { const s = Math.sin(i * 127.1 + 3.7) * 43758.5; return (s - Math.floor(s)) * 2 - 1; }; // repeatable -1..1

class Head extends Mesher {
  constructor(base = M4(0, 0, 0)) { super(); this.base = base; this.k = 0; }
  put(g, m, c, shade) { return this.add(g, this.base.clone().multiply(m), c, shade); }
  // Petals in a circle. No two are quite the same, like on a real flower.
  ring(n, o) {
    const g = petal(o), loose = o.loose ?? 1;
    for (let i = 0; i < n; i++) {
      const j = ++this.k, a = (i / n) * Math.PI * 2 + (o.off || 0) + wob(j) * .07 * loose, s = 1 + wob(j + 50) * .06 * loose;
      this.put(g, M4(0, o.y || 0, 0, 0, a, wob(j + 90) * .075 * loose).multiply(M4(o.r || 0, 0, 0, wob(j + 20) * .1 * loose, 0, 0, s)), null, 1 + wob(j + 130) * .07);
    }
    return this;
  }
  ball(x, y, z, r, c, sy = 1) { return this.put(!HI ? ballFar : r < .016 && sy < 3 ? bead : ball, M4(x, y, z, 0, 0, 0, r, r * sy, r), c); }
  // Little beads in a sunflower spiral over a dome of radius r.
  seeds(n, r, y, size, cs, dome = .35, inner = 0) {
    if (!HI) { n = Math.ceil(n / 4); size *= 1.7; }
    for (let i = 0; i < n; i++) { const a = i * 2.39996, f = Math.sqrt(inner * inner + (1 - inner * inner) * (i + .5) / n), q = r * f; this.put(HI ? bead : beadFar, M4(Math.cos(a) * q, y + dome * r * (1 - f * f), Math.sin(a) * q, 0, 0, 0, size), cs[Math.floor(f * cs.length * .999)], 1 + wob(i) * .1); }
    return this;
  }
  // Thin threads with a bead on top.
  threads(n, r, h, c, top, size = .009) {
    if (!HI) n = Math.ceil(n / 3);
    for (let i = 0; i < n; i++) { const a = i / n * 6.283 + wob(i) * .1, q = r * (1 + wob(i + 9) * .2), hh = h * (1 + wob(i + 5) * .15); this.put(rod, M4(Math.cos(a) * q * .5, hh / 2, Math.sin(a) * q * .5, 0, -a, -Math.atan2(q, hh), .003, Math.hypot(q, hh), .003), c); this.put(HI ? bead : beadFar, M4(Math.cos(a) * q, hh, Math.sin(a) * q, 0, 0, 0, size), top); }
    return this;
  }
}
const rod = new T.CylinderGeometry(1, 1, 1, 4, 1, true);
const layers = (h, rows) => rows.forEach((r, i) => h.ring(r.n, { off: i * .62, ...r }));
const floret = f => { const h = new Head(); f(h); return h.build(); };
const GA = 2.39996, STEM = .5, FACE = .5;

const roseOf = (dark, mid, lite) => h => {
  layers(h, [
    { n: 5, len: .175, wid: .185, tilt: 2, bend: 62, cup: .35, shape: 'drop', c0: mid, c1: lite },
    { n: 5, len: .165, wid: .175, tilt: 24, bend: 58, cup: .45, shape: 'drop', c0: dark, c1: lite, y: .006 },
    { n: 5, len: .155, wid: .155, tilt: 44, bend: 52, cup: .6, shape: 'drop', c0: dark, c1: mid, y: .01 },
    { n: 4, len: .15, wid: .13, tilt: 60, bend: 44, cup: .8, shape: 'drop', c0: dark, c1: mid, y: .014 },
    { n: 4, len: .145, wid: .1, tilt: 74, bend: 28, cup: 1, shape: 'drop', c0: dark, c1: mid, y: .018 },
    { n: 3, len: .14, wid: .066, tilt: 84, bend: 14, cup: 1.2, shape: 'drop', c0: dark, c1: dark, y: .02 }]);
  sepals(h);
};
const sepals = (h, len = .1, n = 5) => h.ring(n, { len, wid: .035, tilt: -12, bend: -35, shape: 'point', c0: '#3f8a41', c1: '#79bf5c', y: -.004 });

const RECIPES = {
  tulip: { leaf: 'long', make(h) { const o = { cup: .55, shape: 'drop', c0: '#ffb53c', c1: '#ef2f3f', rim: .2, ao: .12, loose: .4 };
    layers(h, [{ n: 3, len: .24, wid: .2, tilt: 26, bend: 92, ...o, off: 0 }, { n: 3, len: .24, wid: .195, tilt: 34, bend: 76, ...o, off: 1.047, c1: '#ff5055' }]); h.threads(5, .03, .12, '#f5e07a', '#3a2140'); } },
  crocus: { stem: .3, leaf: 'long', make(h) { const o = { cup: .5, shape: 'drop', c0: '#efe2ff', c1: '#8749dd', vein: .28, loose: .6 };
    layers(h, [{ n: 3, len: .21, wid: .12, tilt: 36, bend: 44, ...o, off: 0 }, { n: 3, len: .205, wid: .115, tilt: 54, bend: 30, ...o, off: 1.047, c1: '#a06cf0' }]); h.threads(4, .02, .15, '#ffb31a', '#ff8a00', .012); } },
  poppy: { lean: FACE * .75, make(h) { const o = { cup: .3, shape: 'fan', ruf: .09, c0: '#3d0a14', c1: '#ff3a2c', rim: .1 };
    layers(h, [{ n: 2, len: .2, wid: .27, tilt: 14, bend: 44, ...o, off: 0 }, { n: 2, len: .195, wid: .26, tilt: 18, bend: 44, ...o, off: 1.571 }, { n: 4, len: .15, wid: .17, tilt: 34, bend: 40, ...o, off: .78, c1: '#f2281e' }]);
    h.ball(0, .035, 0, .036, '#4d6b2f', 1.1); h.threads(22, .065, .05, '#1d1226', '#1d1226', .009); } },
  marigold: { make(h) { const o = { shape: 'fan', ruf: .07, frill: .05, c0: '#c93f04', loose: .7, rim: .1, ao: .4 };
    layers(h, [{ n: 11, len: .15, wid: .092, tilt: 26, bend: -34, c1: '#ff8a10', ...o }, { n: 11, len: .148, wid: .088, tilt: 44, bend: -40, c1: '#ff951a', ...o }, { n: 10, len: .144, wid: .08, tilt: 59, bend: -42, c1: '#ffa024', ...o }, { n: 8, len: .14, wid: .072, tilt: 72, bend: -36, c1: '#ffac30', ...o }, { n: 6, len: .136, wid: .06, tilt: 82, bend: -20, c1: '#ffb83c', ...o }]); h.ball(0, 0, 0, .03, '#5a9a45', 1.7); } },
  bluebell: { spike: 1, leaf: 'long', make(h) {
    const bell = floret(b => { b.ring(6, { len: .1, wid: .044, tilt: 38, bend: 58, cup: .4, seg: HI ? 5 : 2, shape: 'strap', c0: '#3a4ccf', c1: '#7f9dff', loose: 0, ao: .1 }); b.ring(6, { len: .036, wid: .04, tilt: 62, bend: -95, r: .031, y: .084, seg: HI ? 3 : 1, shape: 'point', c0: '#7f9dff', c1: '#c3d2ff', loose: 0, ao: 0 }); });
    const n = 9; for (let i = 0; i < n; i++) { const a = i * 2.1, y = .07 + i * .028, R = .062 - i * .0035, k = 1 - i * .055; // each bell hangs from a small arching stalk
      const tipX = Math.cos(a) * R, tipZ = Math.sin(a) * R; h.put(rod, M4(tipX / 2, y, tipZ / 2, 0, -a, Math.PI / 2 - .25, .0045, R * 1.05, .0045), '#5c9a50'); h.put(bell, M4(tipX * 1.05, y + .004, tipZ * 1.05, 0, -a, Math.PI + .3, k), null, 1 + wob(i) * .07); }
    h.put(rod, M4(0, .15, 0, 0, 0, 0, .008, .32, .008), '#5c9a50'); h.ball(0, .318, 0, .011, '#5a6fe0', 1.9); } },
  daffodil: { lean: FACE * 1.5, leaf: 'long', make(h) {
    layers(h, [{ n: 3, len: .185, wid: .13, tilt: 4, bend: -8, shape: 'point', c0: '#ffd83a', c1: '#fff08a', off: 0 }, { n: 3, len: .18, wid: .12, tilt: 12, bend: -8, shape: 'point', c0: '#ffd83a', c1: '#fff5a8', off: 1.047 }]);
    h.ring(9, { len: .125, wid: .062, tilt: 86, bend: -52, cup: .2, shape: 'fan', ruf: .25, r: .03, c0: '#f59a0c', c1: '#ff6f00', ao: .45, loose: .4 }); h.threads(6, .015, .09, '#ffe27a', '#ffd23f'); } },
  carnation: { make(h) { const o = { shape: 'fan', ruf: .075, frill: .075, seg: 6, c0: '#c2185b', loose: .8, rim: .3, ao: .42, vein: .1 };
    layers(h, [{ n: 9, len: .185, wid: .13, tilt: 30, bend: -40, c1: '#ff9dc6', ...o }, { n: 9, len: .182, wid: .125, tilt: 47, bend: -46, c1: '#ff8fbd', ...o }, { n: 8, len: .178, wid: .115, tilt: 62, bend: -46, c1: '#ff82b4', ...o }, { n: 7, len: .175, wid: .1, tilt: 74, bend: -38, c1: '#ff76ab', ...o }, { n: 5, len: .172, wid: .085, tilt: 84, bend: -22, c1: '#ff6aa2', ...o }]);
    h.ball(0, .045, 0, .024, '#e0508c', 1.7); h.ball(0, -.02, 0, .036, '#5d9b4e', 1.7); h.ring(5, { len: .06, wid: .035, tilt: 74, bend: -30, r: .02, shape: 'point', c0: '#5d9b4e', c1: '#7dbb62' }); } },
  cosmos: { lean: FACE, make(h) { h.ring(8, { len: .2, wid: .14, tilt: 6, bend: 10, shape: 'fan', notch: .07, c0: '#b81e70', c1: '#ff93c8', vein: .2 }); h.ball(0, .008, 0, .032, '#d98a0c', .6); h.seeds(34, .034, .02, .0075, ['#ffd23f', '#ffb81c'], .5); sepals(h, .09, 8); } },
  gerbera: { lean: FACE, make(h) { layers(h, [
    { n: 19, len: .2, wid: .058, tilt: 0, bend: 10, shape: 'strap', c0: '#f04410', c1: '#ff9040' }, { n: 17, len: .17, wid: .052, tilt: 13, bend: 10, y: .01, shape: 'strap', c0: '#f55014', c1: '#ffa354' }, { n: 14, len: .085, wid: .026, tilt: 30, bend: 8, y: .016, r: .022, shape: 'thin', seg: 3, c0: '#ff7a2a', c1: '#ffc98a' }]);
    h.ball(0, .014, 0, .044, '#3c1a14', .5); h.seeds(46, .05, .028, .0072, ['#6b2c1a', '#ffd24a', '#ffe48a'], .3); sepals(h, .12, 9); } },
  sunflower: { lean: FACE * 1.3, stem: .64, thick: 1.8, leaf: 'wide', make(h) { layers(h, [
    { n: 19, len: .165, wid: .075, r: .085, tilt: -2, bend: 16, shape: 'point', c0: '#ef8f05', c1: '#ffd01a', vein: .2 }, { n: 18, len: .15, wid: .07, r: .083, tilt: 14, bend: 18, shape: 'point', c0: '#f29a08', c1: '#ffda34', vein: .2, y: .006 }]);
    h.ball(0, -.004, 0, .108, '#3b200f', .32); h.seeds(110, .105, .022, .0098, ['#5b3a14', '#3b2210', '#6d431b', '#c98a1f'], .14); sepals(h, .19, 13); } },
  rose: { make: roseOf('#7c0a20', '#d51f3b', '#ff5a6e') },
  lavender: { spike: 1, make(h) { const f = floret(b => { b.ring(5, { len: .026, wid: .022, tilt: 40, bend: -40, seg: HI ? 2 : 1, c0: '#6c46c4', c1: '#c3a6ff' }); if (HI) b.ball(0, -.006, 0, .011, '#5a3da8', 1.5); });
    const n = HI ? 38 : 20; for (let i = 0; i < n; i++) { const t = i / n, a = i * GA, y = t * .3 + Math.floor(t * 7) * .004, r = .036 * (1 - t * .6); h.put(f, M4(Math.cos(a) * r, y, Math.sin(a) * r, 0, -a, -1 + t * .5, HI ? 1.1 : 1.6), null, 1 + wob(i) * .14); } h.ball(0, .14, 0, .02, '#7a56cf', 7); } },
  hyacinth: { spike: 1, thick: 1.6, stem: .34, leaf: 'long', make(h) {
    const f = floret(b => { b.ring(6, { len: .046, wid: .024, tilt: 24, bend: -50, y: .02, seg: HI ? 3 : 1, shape: 'drop', c0: '#e23d86', c1: '#ffb4d4', loose: .25, ao: .15 }); if (HI) b.ball(0, .012, 0, .011, '#d02f78', 1.6).put(bead, M4(0, .026, 0, 0, 0, 0, .006), '#ffe9a8'); });
    h.ball(0, .15, 0, .042, '#b92a6c', 3.7); const rows = HI ? 9 : 7, per = HI ? 7 : 5; // tidy rings of star florets
    for (let j = 0; j < rows; j++) for (let i = 0; i < per; i++) { const t = j / (rows - 1), a = (i + (j % 2) / 2) / per * 6.283, R = .05 * (1 - t ** 3 * .75); h.put(f, M4(Math.cos(a) * R, t * .3, Math.sin(a) * R, 0, -a, -1.5 + t ** 2 * 1.15, (HI ? 1.12 : 1.4) * (1 - t * .15)), null, 1 + wob(j * 9 + i) * .08); } } },
  iris: { leaf: 'long', make(h) {
    h.ring(3, { len: .245, wid: .165, tilt: 46, bend: -138, cup: .1, shape: 'drop', ruf: .1, c0: '#ffce3a', c1: '#5a2bc8', vein: .3, loose: .4 });
    h.ring(3, { len: .225, wid: .15, tilt: 58, bend: 62, cup: .4, shape: 'drop', ruf: .1, off: 1.047, c0: '#b18cff', c1: '#8653ea', loose: .4 });
    h.ring(3, { len: .1, wid: .045, tilt: 38, bend: -30, y: .012, c0: '#fff0a8', c1: '#a67bf5', loose: .3 }); } },
  anemone: { lean: FACE, make(h) { layers(h, [
    { n: 6, len: .185, wid: .16, tilt: 6, bend: 20, shape: 'drop', c0: '#b7a3e6', c1: '#ffffff', vein: .07 }, { n: 6, len: .165, wid: .145, tilt: 18, bend: 20, y: .008, shape: 'drop', c0: '#a892df', c1: '#fdfbff', vein: .07 }]);
    h.ball(0, .024, 0, .034, '#17122e', .85); h.threads(26, .068, .04, '#2a2350', '#17122e', .0085); } },
  mum: { lean: FACE * .5, make(h) { [[19, -6, .185], [18, 10, .175], [16, 26, .16], [14, 42, .14], [11, 58, .12], [8, 74, .1]].forEach(([n, tilt, len], i) =>
    h.ring(n, { len, wid: .04, tilt, bend: 30, off: i * .3, y: i * .006, seg: 5, cup: .7, shape: 'strap', c0: '#dd940a', c1: i > 3 ? '#ffe96b' : '#ffd43a' })); } },
  lily: { lean: FACE * 1.2, make(h) { const o = { cup: .3, shape: 'point', bend: -96, seg: 9, loose: .5 };
    h.ring(3, { len: .28, wid: .11, tilt: 60, ...o, c0: '#c3e08a', c1: '#ffffff' }); h.ring(3, { len: .275, wid: .13, tilt: 56, ...o, off: 1.047, c0: '#ff8fb8', c1: '#fff6fa', vein: .16 });
    h.threads(6, .075, .17, '#cfe8a0', '#b5451a', .015); h.put(rod, M4(0, .1, 0, 0, 0, 0, .006, .2, .006), '#cfe8a0'); h.ball(0, .2, 0, .012, '#8a5fa8', .7); } },
  ranunculus: { make(h) { [[9, 2, .175], [9, 20, .165], [8, 36, .15], [8, 50, .135], [7, 62, .12], [6, 73, .105], [5, 82, .092]].forEach(([n, tilt, len], i) =>
    h.ring(n, { len, wid: .135 - i * .013, tilt, bend: 52 - i * 4, cup: .5, off: i * .4, y: i * .003, seg: 5, shape: 'drop', c0: '#e8551f', c1: ['#ffc7a0', '#ffb88c', '#ffa978', '#ff9a64', '#ff8c53', '#f97f45', '#ee7138'][i] })); h.ball(0, .05, 0, .024, '#7fae3f'); } },
  hydrangea: { thick: 1.5, leaf: 'wide', make(h) {
    const fl = ['#5b86ee', '#7aa3ff', '#9a93ff', '#8ec5ff', '#b8a4ff'].map(c => floret(b => { b.ring(4, { len: .043, wid: .046, tilt: 8, bend: 10, seg: HI ? 4 : 2, shape: 'drop', c0: '#e9f0ff', c1: c }); if (HI) b.put(bead, M4(0, .005, 0, 0, 0, 0, .006), '#f5f2c0'); }));
    h.ball(0, .06, 0, .12, '#4469bd', .8); const N = HI ? 72 : 44;
    for (let i = 0; i < N; i++) { const t = (i + .5) / N, ph = Math.acos(1 - 1.6 * t), a = i * GA, n = new T.Vector3(Math.sin(ph) * Math.cos(a), Math.cos(ph), Math.sin(ph) * Math.sin(a)), r = 1 + wob(i) * .05;
      h.put(fl[i * 3 % 5], new T.Matrix4().compose(new T.Vector3(n.x * .148 * r, .06 + n.y * .12 * r, n.z * .148 * r), new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), n).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), i)), new T.Vector3().setScalar(HI ? 1 : 1.25)), null, 1 + wob(i + 7) * .08); } } },
  peony: { leaf: 'wide', make(h) { const o = { cup: .55, shape: 'drop', ruf: .04, rim: .2, ao: .38, loose: .8 }; layers(h, [
    { n: 6, len: .24, wid: .23, tilt: -8, bend: 78, c0: '#d63a7b', c1: '#ffb3d0', ...o }, { n: 7, len: .225, wid: .2, tilt: 10, bend: 80, c0: '#d63a7b', c1: '#ff9fc4', ...o }, { n: 7, len: .21, wid: .175, tilt: 26, bend: 78, c0: '#d03374', c1: '#ff8cb8', ...o },
    { n: 7, len: .19, wid: .145, tilt: 42, bend: 68, c0: '#c92c6d', c1: '#ff7aad', ...o }, { n: 7, len: .175, wid: .115, tilt: 58, bend: 50, c0: '#c02565', c1: '#ff6ca4', frill: .05, ...o }, { n: 6, len: .165, wid: .09, tilt: 74, bend: 24, c0: '#b81f5e', c1: '#ff5f9b', frill: .06, ...o }]); } },
  calla: { leaf: 'wide', make(h) {
    const P = [], C = [], I = [], n = HI ? 26 : 12, m = HI ? 10 : 5, a = col('#b9d98a'), b = col('#fffdf6');
    for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) {
      const t = j / m, an = (i / n - .5) * 6.6, tip = Math.max(0, Math.cos(an * .955)), r = .013 + .1 * t ** 2 + tip ** 3 * .075 * t ** 4 + (i / n) * .006, curl = t ** 6 * .025;
      P.push(Math.cos(an) * r, .21 * t + tip ** 2 * .07 * t ** 3 - (1 - tip) * .045 * t ** 3 - curl, Math.sin(an) * r); const k = 1 - .2 * (1 - t);
      C.push(mix(a.r, b.r, t ** .7) * k, mix(a.g, b.g, t ** .7) * k, mix(a.b, b.b, t ** .7) * k); if (j && i) { const q = j * (n + 1) + i; I.push(q - n - 2, q - 1, q - n - 1, q - n - 1, q - 1, q); }
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('color', new T.BufferAttribute(new Float32Array(C), 3)); g.setIndex(I); g.computeVertexNormals();
    h.put(g, M4(0, 0, 0, .3, -.8)); h.put(HI ? ball : ballFar, M4(.012, .13, .02, .3, 0, 0, .0125, .075, .0125), '#ffc21a'); } },
  dahlia: { lean: FACE * .5, make(h) { [[16, -4, .21], [15, 12, .2], [14, 28, .18], [12, 44, .155], [10, 60, .125], [7, 76, .1]].forEach(([n, tilt, len], i) =>
    h.ring(n, { len, wid: .068 - i * .004, tilt, bend: 16, cup: .95, off: i * .22, y: i * .008, seg: 5, shape: 'point', c0: '#5f0725', c1: ['#ff7f8c', '#fa5b70', '#ea3d58', '#d62a49', '#bd1c3d', '#a01233'][i] })); } },
  delphinium: { spike: 1, stem: .36, make(h) {
    const f = floret(b => { b.ring(5, { len: .062, wid: .054, tilt: 16, bend: 12, seg: HI ? 4 : 2, shape: 'drop', c0: '#7fa0ff', c1: '#2f55e6', loose: .5 }); b.ring(3, { len: .022, wid: .02, tilt: 45, y: .004, seg: 2, c0: '#ffffff', c1: '#ffffff' }); });
    const n = HI ? 28 : 20; for (let i = 0; i < n; i++) { const t = i / n, a = i * GA, k = 1 - t * .68, r = .046 * k; h.put(f, M4(Math.cos(a) * r, t * .38, Math.sin(a) * r, 0, -a, -1.25 + t * .3, k * 1.08), null, 1 + wob(i) * .1); } h.ball(0, .2, 0, .012, '#5d9b4e', 17); } },
  orchid: { lean: FACE * 1.7, leaf: 'wide', make(h) {
    const one = floret(b => {
      b.ring(3, { len: .145, wid: .095, tilt: 2, bend: 12, off: Math.PI / 2, c0: '#ffffff', c1: '#dd8bf2', vein: .16, loose: .3 });
      const side = petal({ len: .165, wid: .185, tilt: 6, bend: 12, shape: 'drop', c0: '#fdf1ff', c1: '#c451e6', vein: .2 }); b.put(side, M4(0, .008, 0, 0, .28)); b.put(side, M4(0, .008, 0, 0, Math.PI - .28));
      const lip = petal({ len: .1, wid: .08, tilt: 58, bend: -110, cup: .8, shape: 'fan', ruf: .1, c0: '#ffd02e', c1: '#8a1aa6' }); b.put(lip, M4(0, .012, 0, 0, -Math.PI / 2)); for (const s of [-.7, .7]) b.put(petal({ len: .045, wid: .032, tilt: 62, bend: 20, c0: '#ffd02e', c1: '#a02fc0' }), M4(0, .014, 0, 0, -Math.PI / 2 + s)); b.ball(0, .03, .004, .014, '#fff3b0', 1.2); });
    h.put(one, M4(0, .05, 0)); h.put(one, M4(.1, .03, .17, .12, .2, -.1, .84)); h.put(one, M4(-.1, .02, -.14, -.1, -.2, .1, .74)); } },
  paradise: { thick: 1.9, leaf: 'wide', make(h) {
    h.put(petal({ len: .34, wid: .085, tilt: 8, bend: 18, cup: 2.2, shape: 'thin', c0: '#3f8d52', c1: '#e0455a' }), M4(-.07, -.01, 0));
    [[62, .24, -.2], [80, .29, .14], [98, .28, -.12], [114, .23, .2], [48, .19, .1]].forEach(([tilt, len, a], i) => h.put(petal({ len, wid: .066, tilt, bend: 10, cup: .8, shape: 'point', c0: '#ff5a00', c1: '#ffb521', vein: .22 }), M4(0, .02, (i - 2) * .01, 0, a)));
    h.put(petal({ len: .26, wid: .05, tilt: 34, bend: 8, cup: 1.4, shape: 'thin', c0: '#1c2bb8', c1: '#5a78ff' }), M4(0, .035, .006, 0, .08)); h.put(petal({ len: .2, wid: .04, tilt: 46, bend: 8, cup: 1.4, shape: 'thin', c0: '#1c2bb8', c1: '#4a63ff' }), M4(0, .035, -.006, 0, -.12)); } },
  bluepoppy: { lean: FACE, make(h) { const o = { cup: .3, shape: 'fan', ruf: .09, c0: '#6a4be0' }; layers(h, [
    { n: 4, len: .22, wid: .26, tilt: 6, bend: 36, c1: '#2fb4ff', ...o }, { n: 4, len: .19, wid: .21, tilt: 22, bend: 36, off: .78, c1: '#6fd4ff', ...o }]); h.ball(0, .04, 0, .025, '#a5d65a', 1.4); h.threads(30, .07, .06, '#ffe08a', '#ffb20f', .0095); } },
  lotus: { thick: 1.5, make(h) { const o = { cup: .6, shape: 'point', seg: 8, vein: .16, c0: '#fff3dc' }; [[9, 4, .25, '#ff86b6'], [9, 24, .235, '#ff9bc4'], [8, 42, .215, '#ffb0d0'], [7, 58, .19, '#ffc6dc']].forEach(([n, tilt, len, c1], i) =>
    h.ring(n, { len, wid: .115 - i * .006, tilt, bend: 44, off: i * .37, c1, ...o })); h.put(new T.CylinderGeometry(.045, .026, .07, 14), M4(0, .05, 0), '#e8d24a'); h.seeds(11, .036, .088, .0065, ['#7f9c2f'], 0); h.threads(26, .062, .07, '#ffe58a', '#ffc21f', .008); } },
  protea: { thick: 1.8, leaf: 'wide', make(h) { const o = { cup: .7, shape: 'point', rim: .45 }; [[13, 26, .235, '#f4527f'], [13, 40, .235, '#ff6f97'], [12, 54, .23, '#ff8cad'], [11, 66, .215, '#ffa9c1']].forEach(([n, tilt, len, c1], i) =>
    h.ring(n, { len, wid: .068, tilt, bend: 28, off: i * .25, c0: '#86a05c', c1, ...o })); h.ball(0, .085, 0, .066, '#d98a9f', 1.25); h.seeds(80, .068, .115, .009, ['#8e3b5a', '#c9607f', '#f2a7b8'], 1); } },
  blackrose: { make: roseOf('#0b0309', '#33102a', '#74305c') },
  daisy: { lean: FACE * 1.1, make(h) { const o = { shape: 'strap', vein: .06, ao: .16 }; layers(h, [
    { n: 17, len: .185, wid: .068, r: .03, tilt: -2, bend: 14, c0: '#f3e7c4', c1: '#ffffff', ...o }, { n: 16, len: .17, wid: .062, r: .03, tilt: 9, bend: 14, y: .008, c0: '#fff2d0', c1: '#ffffff', ...o }]);
    h.ball(0, .008, 0, .056, '#e89c08', .5); h.seeds(90, .058, .022, .0078, ['#ffd843', '#ffc51f', '#f7ab0a'], .35); sepals(h, .1, 10); } }
};

function buildFlower(id) {
  const r = RECIPES[id], stem = r.stem || STEM, th = (r.thick || 1) * .0115;
  const h = new Head(M4(0, stem, 0, r.lean || 0)); r.make(h);
  // a gently bent stem
  const curve = [[0, 0, 0], [.012, stem * .35, .006], [-.004, stem * .7, .008], [0, stem + .006, 0]], n = HI ? 4 : 1;
  const pt = t => { const i = Math.min(2, Math.floor(t * 3)), f = t * 3 - i; return new T.Vector3().fromArray(curve[i]).lerp(new T.Vector3().fromArray(curve[i + 1]), f); };
  const seg = new T.CylinderGeometry(1, 1.06, 1, HI ? 8 : 4, 1, true);
  for (let i = 0; i < n; i++) { const a = pt(i / n), b = pt((i + 1) / n), d = b.clone().sub(a), l = d.length(); h.add(seg, new T.Matrix4().compose(a.add(b).multiplyScalar(.5), new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()), new T.Vector3(th, l * 1.03, th)), '#4a8f45', .85 + i * .06); }
  const cut = { v: h.p.length / 3, i: h.i.length }; // bouquets use the flower without its leaves
  const L = { long: { len: stem * .85, wid: .055, tilt: 78, bend: -38, cup: .9, shape: 'thin' }, wide: { len: .23, wid: .13, tilt: 50, bend: -62, cup: .4, shape: 'point' } }[r.leaf] || { len: .21, wid: .085, tilt: 52, bend: -50, cup: .5, shape: 'point' };
  const leaf = petal({ ...L, c0: '#2f7438', c1: '#74bf58', vein: -.22, rim: .06 });
  if (r.leaf === 'long') for (const a of [.6, 2.9, 4.9]) h.add(leaf, M4(0, .01, 0, 0, a, 0, 1 + Math.sin(a) * .12));
  else [[.2, .6, 1], [.36, 3.4, .9], [.55, 5.2, .7]].forEach(([y, a, s]) => h.add(leaf, M4(0, stem * y, 0, 0, a, 0, s)));
  const g = h.build(); g.userData.cut = cut; return g;
}
const buildAll = hi => { HI = hi; const o = Object.fromEntries(FLOWERS.map(x => [x.id, buildFlower(x.id)])); HI = true; return o; };
export const GEO = buildAll(true), GEO_FAR = buildAll(false);

export const windTime = { value: 0 };
export const flowerMat = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
flowerMat.onBeforeCompile = s => {
  s.uniforms.uWind = windTime;
  s.vertexShader = 'uniform float uWind;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
  #ifdef USE_INSTANCING // planted flowers sway a little
    float sway = sin(uWind * 1.7 + instanceMatrix[3].x * 1.9 + instanceMatrix[3].z * 1.3) * 0.06 * position.y * position.y;
    transformed.x += sway; transformed.z += sway * 0.6;
  #endif`);
  // Petals let some light through, so their shaded side keeps its colour.
  s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight = mix(outgoingLight, diffuseColor.rgb, 0.3);\n#include <opaque_fragment>');
};

// ---------- bouquets ----------
const RAINBOW = ['#ff5d5d', '#ff9f43', '#ffd93d', '#5fc96b', '#4aa8ff', '#9b6bff'], PARTY = ['#ff4f9a', '#ffd23f', '#37c2a8', '#5b8cf5'];
function paperColor(p, u, v, nu) { // u = panel number around, v = 0 bottom to 1 top
  const alt = p.alt || '#ffffff';
  switch (p.style) {
    case 'stripes': return u % 4 < 2 ? p.color : alt;
    case 'checks': return (Math.floor(u / 2) + Math.floor(v * 7)) % 2 ? p.color : alt;
    case 'bands': return Math.floor(v * 7) % 2 ? alt : p.color;
    case 'zigzag': return (Math.floor(v * 14 + Math.abs(u % 6 - 3))) % 5 < 2 ? alt : p.color;
    case 'rainbow': return RAINBOW[Math.floor(u / nu * 12) % 6];
    case 'confetti': { const r = Math.abs(wob(u * 13 + Math.floor(v * 14) * 7)); return r > .72 ? PARTY[Math.floor(r * 97) % 4] : p.color; }
    case 'fade': return [p.color, alt, v];
    default: return p.color;
  }
}
// A paper cone with a wavy top edge, drawn panel by panel so patterns stay crisp.
function wrapCone(p, bottom, top, y0, y1, wave, plain) {
  const nu = p.style && !plain ? 48 : 32, nv = p.style && !plain ? 14 : 3, P = [], C = [], c = new T.Color();
  const at = (u, v) => { const a = u / nu * Math.PI * 2, r = mix(bottom, top, v ** 1.15) * (1 + Math.cos(a * 8) * wave * v), y = mix(y0, y1, v) + Math.cos(a * 8) * wave * .5 * v * v; return [Math.cos(a) * r, y, Math.sin(a) * r]; };
  for (let u = 0; u < nu; u++) for (let j = 0; j < nv; j++) {
    const v = j / nv, w = (j + 1) / nv, k = plain ? plain : paperColor(p, u, v, nu); if (Array.isArray(k)) c.copy(col(k[0])).lerp(col(k[1]), k[2]); else c.copy(col(k));
    const s = .84 + .16 * v + (u % 4 === 0 ? -.05 : 0);
    P.push(...at(u, v), ...at(u + 1, w), ...at(u + 1, v), ...at(u, v), ...at(u, w), ...at(u + 1, w)); for (let q = 0; q < 6; q++) C.push(c.r * s, c.g * s, c.b * s);
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('color', new T.BufferAttribute(new Float32Array(C), 3)); g.computeVertexNormals(); return g;
}
const torus = new T.TorusGeometry(1, .16, 8, 24);
const bowCache = {};
// A bouquet as one mesh. Its handle is at the origin, flowers point up. More flowers make it wider and taller.
export function bouquetGeo(items, paperId, wrapped = true) {
  const n = items.length, spread = Math.min(.82, .16 + Math.sqrt(n) * .125), extra = wrapped ? Math.max(0, Math.sqrt(n) - 2) * .075 : 0;
  // In big bouquets only the dozen flowers facing you get the detailed version.
  const facing = new Set(items.map((_, i) => [i, Math.sin(-i * GA) * Math.sqrt(i) - (i < 4 ? 9 : 0)]).sort((a, b) => a[1] - b[1]).slice(0, 13).map(x => x[0]));
  const parts = items.map((x, i) => {
    const q = Math.sqrt((i + .3) / Math.max(1, n)) * spread, a = i * GA;
    return { geo: (facing.has(i) ? GEO : GEO_FAR)[x.id], m: new T.Matrix4().makeRotationAxis(new T.Vector3(Math.cos(a), 0, Math.sin(a)), q).multiply(M4(0, .02 + extra - q * .05, 0, 0, a * .3)) };
  });
  if (wrapped) {
    const p = PAPERS.find(x => x.id === paperId) || PAPERS[0], h = .4 + extra * .75, top = Math.tan(Math.min(.8, spread)) * h * .92 + .07, tie = .045 + top * .12, W = new Mesher();
    W.add(wrapCone(p, tie * .8, top * .97, .03, h * 1.13, .05, '#fffdfa')); W.add(wrapCone(p, tie, top, 0, h, .035));
    W.add(wrapCone(p, tie, tie * 1.7, .03, -.09, .06)); // the gathered end below the ribbon
    W.add(torus, M4(0, .035, 0, Math.PI / 2, 0, 0, tie * 1.12, tie * 1.12, tie * 1.6), p.ribbon);
    const key = p.ribbon; bowCache[key] ||= [petal({ len: .13, wid: .085, tilt: 34, bend: -50, cup: .9, shape: 'drop', c0: key, c1: key, rim: .1 }), petal({ len: .17, wid: .04, tilt: -50, bend: -30, shape: 'fan', c0: key, c1: key, rim: .1 })];
    const s = .75 + top;
    for (const a of [-.75, -2.39]) W.add(bowCache[key][0], M4(0, .035, tie * 1.1, 0, a, 0, s)); for (const a of [-1.2, -1.94]) W.add(bowCache[key][1], M4(0, .035, tie * 1.1, 0, a, 0, s)); W.add(ball, M4(0, .04, tie * 1.25, 0, 0, 0, .02 * s), p.ribbon);
    parts.push({ geo: W.build(), m: M4(0, 0, 0) });
  }
  return merge(parts);
}

// Draws every flower and paper once to make the menu pictures. Uses its own small renderer, then throws it away.
export function makeIcons(size = 128) {
  const renderer = new T.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(27, 1, .1, 10), out = { flowers: {}, papers: {} };
  scene.add(new T.HemisphereLight('#ffffff', '#c9b5d4', 2.3));
  const sun = new T.DirectionalLight('#fff3df', 2.2); sun.position.set(1.5, 2, 1.5); scene.add(sun);
  const mat = flowerMat.clone(); mat.onBeforeCompile = flowerMat.onBeforeCompile;
  const mesh = new T.Mesh(GEO.rose, mat); scene.add(mesh); renderer.setSize(size, size, false);
  const snap = () => { renderer.render(scene, cam); const c = document.createElement('canvas'); c.width = c.height = size; c.getContext('2d').drawImage(renderer.domElement, 0, 0); return c; };
  for (const x of FLOWERS) {
    mesh.geometry = GEO[x.id].clone();
    const r = RECIPES[x.id], y = (r.stem || STEM) + (r.spike ? .13 : .04), d = r.spike ? 1.1 : 1;
    cam.position.set(0, y + d * .6, d); cam.lookAt(0, y, 0); out.flowers[x.id] = snap(); mesh.geometry.dispose();
  }
  const few = ['daisy', 'cosmos', 'rose', 'daisy', 'cosmos', 'rose'].map(id => ({ id }));
  cam.position.set(0, .62, 1.75); cam.lookAt(0, .3, 0);
  for (const p of PAPERS) { mesh.geometry = bouquetGeo(few, p.id); out.papers[p.id] = snap(); mesh.geometry.dispose(); }
  mat.dispose(); renderer.dispose(); renderer.forceContextLoss();
  return out;
}

// Keeps one small renderer to photograph any bouquet for the menus.
export function makePhotographer(size = 440) {
  let renderer = null, scene, cam, mesh, last = '', photo = null;
  const draw = () => { renderer.render(scene, cam); };
  const copy = () => { const pen = photo.getContext('2d'); pen.clearRect(0, 0, size, size); pen.drawImage(renderer.domElement, 0, 0); };
  const shoot = (items, paperId) => {
    if (!renderer) {
      renderer = new T.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }); renderer.setSize(size, size, false);
      scene = new T.Scene(); cam = new T.PerspectiveCamera(27, 1, .1, 20);
      scene.add(new T.HemisphereLight('#ffffff', '#c9b5d4', 2.3)); const sun = new T.DirectionalLight('#fff3df', 2.2); sun.position.set(1.5, 2, 1.5); scene.add(sun);
      const mat = flowerMat.clone(); mat.onBeforeCompile = flowerMat.onBeforeCompile; mesh = new T.Mesh(GEO.rose, mat); scene.add(mesh);
      renderer.domElement.addEventListener('webglcontextrestored', () => { last = ''; });
    }
    const key = paperId + items.map(x => x.id).join();
    if (key !== last) {
      last = key; if (mesh.geometry !== GEO.rose) mesh.geometry.dispose(); const geo = mesh.geometry = bouquetGeo(items, paperId); geo.computeBoundingBox();
      const { min, max } = geo.boundingBox, y = (min.y + max.y) / 2, half = Math.max(max.y - min.y, max.x - min.x, max.z - min.z) / 2, d = half * 1.02 / Math.tan(27 * Math.PI / 360) + max.z * .6;
      cam.position.set(0, y + d * .2, d); cam.lookAt(0, y, 0); mesh.rotation.y = 0; draw();
    }
    // A new canvas each time: Safari shows one blank when it's put on the page a second time. Emptying the old one frees its memory.
    if (photo) photo.width = 0; photo = document.createElement('canvas'); photo.width = photo.height = size; copy();
    return photo;
  };
  shoot.turn = by => { if (photo) { mesh.rotation.y += by; draw(); copy(); } }; // spins the bouquet in the picture on screen
  return shoot;
}
