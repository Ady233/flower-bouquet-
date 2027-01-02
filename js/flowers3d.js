// Builds every flower from curved, shaded petals. Each flower comes in two versions:
// GEO is the detailed one for close up, GEO_FAR is a light one for flowers further away.
import * as T from '../vendor/three.js';
import { Mesher, merge, col } from './mesher.js';
import { FLOWERS, PAPERS, TREATS, mixParts } from './data.js';

const D = Math.PI / 180;
let HI = true, ULTRA = false; // ULTRA = extra smooth, only for the 360° view
const mix = (a, b, t) => a + (b - a) * t;

// Petal outline: how wide it is at t (0 = base, 1 = tip). k is where it is widest, p how blunt the tip is.
const outline = (b, k, p, end = 0) => t => t < k ? b + (1 - b) * Math.sin(Math.PI / 2 * t / k) : end + (1 - end) * Math.max(0, 1 - ((t - k) / (1 - k)) ** p) ** (1 / p);
const SHAPES = {
  round: outline(.35, .62, 2), point: outline(.4, .42, 1.25), strap: outline(.5, .6, 2.6), drop: outline(.22, .7, 2.1),
  fan: outline(.18, .82, 2.4, .72), thin: outline(.6, .3, 1.15)
};

// One petal growing along +x and curling upwards. Angles are degrees above flat.
// notch dents the tip, ruf waves the edge, frill cuts it into little teeth, vein darkens the middle line, rim lightens the edge.
function petal({ len, wid, tilt = 20, bend = 0, cup = .25, shape = 'round', c0, c1, seg = 7, notch = 0, ruf = 0, frill = 0, vein = .12, rim = .16, ao = .3, fine = wid >= .12 }) { // fine = smoother, for big petals you see up close
  const big = ULTRA && wid >= .05, n = big ? Math.round((seg + (fine ? 4 : 0)) * 1.8) : HI ? seg + (fine ? 4 : 0) : Math.min(seg, 3), across = big && !frill ? (wid >= .1 ? 14 : 8) : HI && (wid >= .07 || frill) ? (frill || fine ? 8 : ruf ? 6 : 4) : 2, W = across + 1;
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

const ball = new T.SphereGeometry(1, 14, 10), ballMid = new T.SphereGeometry(1, 10, 7), ballFar = new T.SphereGeometry(1, 7, 5), bead = new T.SphereGeometry(1, 6, 4), beadFar = new T.SphereGeometry(1, 4, 2);
const M4 = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) =>
  new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz, 'YXZ')), new T.Vector3(sx, sy, sz));
const wob = i => { const s = Math.sin(i * 127.1 + 3.7) * 43758.5; return (s - Math.floor(s)) * 2 - 1; }; // repeatable -1..1

class Head extends Mesher {
  constructor(base = M4(0, 0, 0)) { super(); this.base = base; this.k = 0; }
  put(g, m, c, shade) { return this.add(ULTRA && SMOOTH.get(g) || g, this.base.clone().multiply(m), c, shade); }
  // Petals in a circle. No two are quite the same, like on a real flower.
  ring(n, o) {
    const g = petal({ ...o, fine: o.fine ?? (n <= 8 && o.wid >= .1) }), loose = o.loose ?? 1;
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
const rod = new T.CylinderGeometry(1, 1, 1, 4, 1, true), torus = new T.TorusGeometry(1, .16, 8, 24), torusFar = new T.TorusGeometry(1, .16, 4, 12);
// Rounder stand-ins for the simple shapes, for the 360° view.
const SMOOTH = new Map([[bead, new T.SphereGeometry(1, 9, 6)], [ballFar, new T.SphereGeometry(1, 14, 10)], [ballMid, new T.SphereGeometry(1, 20, 14)], [ball, new T.SphereGeometry(1, 28, 20)], [rod, new T.CylinderGeometry(1, 1, 1, 8, 1, true)], [torus, new T.TorusGeometry(1, .16, 14, 56)]]);
const layers = (h, rows) => rows.forEach((r, i) => h.ring(r.n, { off: i * .62, ...r }));
const floret = f => { const h = new Head(); f(h); return h.build(); };
const GA = 2.39996, STEM = .5, FACE = .5;

// A petal shaped like a piece of a cup, standing around the middle of the flower. Each one starts just inside its neighbour, like in a real rose, so they never cut through each other.
function shell({ r, h, arc, flare = 0, slip = .01, base = .4, c0, c1, ruf = 0, rim = .3 }) {
  const n = ULTRA ? 12 : HI ? 6 : 3, m = Math.max(HI ? 6 : 3, Math.round(arc * (ULTRA ? 10 : HI ? 5 : 1.6))), P = [], C = [], I = [], a = col(c0), b = col(c1);
  for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) {
    const t = i / n, s = j / m * 2 - 1, e = Math.abs(s), q = r * (base + (1 - base) * Math.sin(Math.min(1, t * 1.25) * Math.PI / 2)) + s * slip + flare * t ** 4 * (1 - e ** 4 * .4), y = h * t * (1 - .34 * e ** 3) - flare * .3 * t ** 7 + ruf * Math.sin(s * arc * 5 + r * 90) * t * t, w = s * arc / 2;
    P.push(Math.cos(w) * q, y, Math.sin(w) * q); const z = t ** 1.4, k = (.55 + .45 * t) * (1 - .1 * (1 - e) * (1 - t)), l = rim * t ** 5; C.push(mix(mix(a.r, b.r, z) * k, b.r + (1 - b.r) * .25, l), mix(mix(a.g, b.g, z) * k, b.g + (1 - b.g) * .25, l), mix(mix(a.b, b.b, z) * k, b.b + (1 - b.b) * .25, l));
    if (i && j) { const o = i * (m + 1) + j, u = m + 1; I.push(o - u - 1, o - u, o - 1, o - u, o, o - 1); }
  }
  const g = solidGeo(P, C, I); g.computeVertexNormals(); return g;
}
// rows = [how many, radius, height, how far the lip rolls out, width as a share of the circle]. color(row, petal) gives the two colours.
const shells = (h, rows, color, o = {}) => rows.forEach(([n, r, hh, flare, wide], i) => { for (let q = 0; q < n; q++) { const [c0, c1] = color(i, q), j = i * 7 + q; h.put(shell({ r, h: hh * (1 + wob(j) * .04), arc: Math.PI * 2 / n * wide, flare, slip: r * .085, c0, c1, ...o }), M4(0, o.y || 0, 0, 0, i * 2.1 + q / n * Math.PI * 2 + wob(j + 40) * .08), null, 1 + wob(j + 80) * .05); } if (i === rows.length - 1) egg(h, [0, (o.y || 0) + .012, 0], [r * .5, hh * .22, r * .5], color(i, 0)[0]); }); // the last part closes the bottom
const ROSE = [[1, .014, .15, 0, .97], [2, .029, .153, .002, 1.3], [3, .046, .155, .004, 1.32], [3, .065, .155, .008, 1.35], [4, .085, .15, .014, 1.35], [5, .106, .138, .024, 1.35], [5, .125, .118, .042, 1.35]];
const roseOf = (c0, c1, c2, o) => h => { const a = col(c1), b = col(c2), at = t => '#' + new T.Color().copy(a).lerp(b, t).getHexString(); shells(h, ROSE, i => [c0, at(i / 6)], o); sepals(h); };
const sepals = (h, len = .1, n = 5) => h.ring(n, { len, wid: .035, tilt: -12, bend: -35, shape: 'point', c0: '#3f8a41', c1: '#79bf5c', y: -.004 });

// Little flowers spread over a dome, all facing outwards. how = how far round the dome they go.
function dome(h, f, n, r, y, k, how = 1.6) {
  const up = new T.Vector3(0, 1, 0);
  for (let i = 0; i < n; i++) { const ph = Math.acos(1 - how * (i + .5) / n), a = i * GA, v = new T.Vector3(Math.sin(ph) * Math.cos(a), Math.cos(ph), Math.sin(ph) * Math.sin(a)), q = new T.Quaternion().setFromUnitVectors(up, v).multiply(new T.Quaternion().setFromAxisAngle(up, i * 1.3));
    h.put(Array.isArray(f) ? f[i % f.length] : f, new T.Matrix4().compose(new T.Vector3(v.x * r, y + v.y * r * .85, v.z * r), q, new T.Vector3(k, k, k)), null, 1 + wob(i + 3) * .07); }
}
// A thin stalk from point a to point b.
function link(h, a, b, r, c) { const A = new T.Vector3(...a), d = new T.Vector3(...b).sub(A), l = d.length(); (h.put || h.add).call(h, rod, new T.Matrix4().compose(A.addScaledVector(d, .5), new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()), new T.Vector3(r, l * 1.05, r)), c); }
const dotAt = (h, [x, y, z], r, c) => h.put(!HI ? (r < .02 ? beadFar : ballFar) : r < .013 ? bead : r < .03 ? ballFar : r < .065 ? ballMid : ball, M4(x, y, z, 0, 0, 0, r), c);
const egg = (h, [x, y, z], [a, b, c], k, rz = 0) => h.put(!HI ? (Math.max(a, b, c) < .02 ? beadFar : ballFar) : Math.max(a, b, c) < .022 ? bead : Math.max(a, b, c) < .065 ? ballMid : ball, M4(x, y, z, 0, 0, rz, a, b, c), k);
// A little smile on a face that looks up (leaning heads), and a full face that looks forward.
const smile = (h, y, z, w, c = '#5a2418') => { for (let i = 0; i < 4; i++) { const f = t => [w * (t - .5) * 2, y - .001, z + (1 - (t * 2 - 1) ** 2) * w * .6]; link(h, f(i / 4), f((i + 1) / 4), .0035, c); } };
const face = (h, [x, y, z], w, c = '#3a2050') => { for (const s of [-1, 1]) { egg(h, [x + w * s, y, z], [w * .24, w * .32, w * .13], c); dotAt(h, [x + w * s + w * .06, y + w * .12, z + w * .13], w * .09, '#ffffff'); egg(h, [x + w * 1.5 * s, y - w * .38, z - w * .12], [w * .24, w * .13, w * .08], '#ff7fae'); } for (let i = 0; i < 4; i++) { const f = t => [x + w * .42 * (t - .5) * 2, y - w * .3 - (1 - (t * 2 - 1) ** 2) * w * .26, z + w * .06]; link(h, f(i / 4), f((i + 1) / 4), w * .06, c); } };
// Where the tip of a petal ends up, so something can be placed there.
const tipOf = ({ len, tilt, bend }) => { let x = 0, y = 0; for (let i = 0; i < 40; i++) { const a = (tilt + bend * (i + .5) / 40) * D; x += Math.cos(a) * len / 40; y += Math.sin(a) * len / 40; } return [x, y]; };
// A striped paper cup, wider at the top.
const bucket = (h, r1, r0, height, cs, n) => { const w = r1 * 6.283 / n * 1.12, l = Math.hypot(r1 - r0, height), a = Math.atan2(r1 - r0, height); for (let i = 0; i < n; i++) h.put(new T.BoxGeometry(w, l, .008), M4(0, 0, 0, 0, i / n * 6.283).multiply(M4(0, height / 2, (r0 + r1) / 2, a)), cs[i % cs.length]); };
const halfBall = new T.SphereGeometry(1, 18, 8, 0, Math.PI * 2, 0, Math.PI * .5), cap = new T.SphereGeometry(1, 16, 6, 0, Math.PI * 2, 0, Math.PI * .27), fatRing = new T.TorusGeometry(1, .47, 10, 24).rotateX(Math.PI / 2), fatFar = new T.TorusGeometry(1, .47, 6, 12).rotateX(Math.PI / 2), arch = new T.TorusGeometry(1, .062, 6, 20, Math.PI), archFar = new T.TorusGeometry(1, .062, 4, 10, Math.PI);
// A lightning bolt hanging down from the origin, 1 tall.
const boltGeo = (() => { const o = [[-.12, 0], [.22, 0], [.08, -.38], [.26, -.38], [-.12, -1], [0, -.52], [-.2, -.52]], P = [], tri = [[0, 6, 1], [1, 6, 5], [1, 5, 2], [2, 5, 3], [3, 5, 4]]; for (const [z, f] of [[.05, 1], [-.05, 0]]) for (const t of tri) for (const i of f ? t : [...t].reverse()) P.push(...o[i], z); o.forEach((a, i) => { const b = o[(i + 1) % 7]; P.push(...a, .05, ...b, -.05, ...a, -.05, ...a, .05, ...b, .05, ...b, -.05); }); const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); g.computeVertexNormals(); return g; })();
// A smooth pointed leaf with real thickness, along +x. Looks right from every side, unlike a flat petal.
function blade(len, high, thick, c0, c1, bend = 0, c2) {
  const nu = HI ? 10 : 5, n = HI ? 10 : 4, P = [], C = [], I = [], a = col(c0), b = col(c1), e = col(c2 || c1); let x = 0, y = 0;
  for (let i = 0; i <= n; i++) {
    const t = i / n, an = bend * t * D; if (i) { x += Math.cos(an) * len / n; y += Math.sin(an) * len / n; }
    const w = Math.max(.001, t < .32 ? .55 + .45 * Math.sin(t / .32 * Math.PI / 2) : Math.cos((t - .32) / .68 * Math.PI / 2) ** .85), q = t < .5 ? [a, b, t * 2] : [b, e, t * 2 - 1];
    for (let j = 0; j <= nu; j++) { const u = j / nu * Math.PI * 2, h = Math.sin(u) * high / 2 * w, z = Math.cos(u) * thick / 2 * w, k = .9 + .1 * Math.sin(u); P.push(x - Math.sin(an) * h, y + Math.cos(an) * h, z); C.push(mix(q[0].r, q[1].r, q[2]) * k, mix(q[0].g, q[1].g, q[2]) * k, mix(q[0].b, q[1].b, q[2]) * k); if (i && j) { const o = i * (nu + 1) + j, m = nu + 1; I.push(o - m - 1, o - m, o - 1, o - m, o, o - 1); } }
  }
  const g = solidGeo(P, C, I); g.computeVertexNormals(); return g;
}
const solidGeo = (P, C, I) => { let g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('color', new T.BufferAttribute(new Float32Array(C), 3)); g.setIndex(I); return g; };
// A heart with its point at the origin, growing along +x. dip bends the middle.
function heart(size, c0, c1, dip = 0) {
  const n = HI ? 28 : 14, m = HI ? 4 : 2, P = [], C = [], I = [], a = col(c0), b = col(c1);
  for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) {
    const t = i / n * Math.PI * 2, r = j / m, hx = 16 * Math.sin(t) ** 3 / 34, hy = (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t) + 17) / 29;
    const x = (.6 + (hy - .6) * r) * size, z = hx * r * size, q = r * r; P.push(x, size * (dip * (q - .5) + .1), z); const k = .94 + .06 * r; C.push(mix(a.r, b.r, q) * k, mix(a.g, b.g, q) * k, mix(a.b, b.b, q) * k);
    if (i && j) { const o = j * (n + 1) + i; I.push(o - n - 2, o - n - 1, o - 1, o - n - 1, o, o - 1); }
  }
  const g = solidGeo(P, C, I); g.computeVertexNormals(); return g;
}
// A puffy five-pointed star lying flat.
function starGeo(R, r, high, c0, c1) {
  const P = [], C = [], a = col(c0), b = col(c1), pt = i => { const q = i % 2 ? r : R, t = i * Math.PI / 5; return [Math.cos(t) * q, 0, Math.sin(t) * q]; };
  for (let i = 0; i < 10; i++) for (const s of [1, -.4]) { P.push(0, high * s, 0, ...(s > 0 ? [...pt(i + 1), ...pt(i)] : [...pt(i), ...pt(i + 1)])); const k = s > 0 ? (i % 2 ? 1 : .9) : .7; for (const [c, w] of [[b, 1], [a, 1], [a, 1]]) C.push(c.r * k * w, c.g * k * w, c.b * k * w); }
  const g = solidGeo(P, C, [...Array(P.length / 3).keys()]); g.computeVertexNormals(); return g;
}
// A crescent moon lying flat.
function crescent(R, fat) {
  const n = HI ? 22 : 10, P = [], C = [], I = [], c = [col('#ffe98a'), col('#fffbe0'), col('#ffd84a'), col('#d9a83a')];
  for (let i = 0; i <= n; i++) { const t = (i / n - .5) * 4.5 + Math.PI, w = fat * Math.max(.02, Math.cos((i / n - .5) * Math.PI)) ** .8, x = Math.cos(t), z = Math.sin(t); [[R + w * .5, 0], [R - w * .1, w * .45], [R - w, 0], [R - w * .1, -w * .45]].forEach(([q, y], k) => { P.push(x * q, y, z * q); C.push(c[k].r, c[k].g, c[k].b); }); if (i) for (let k = 0; k < 4; k++) { const o = i * 4, k2 = (k + 1) % 4; I.push(o - 4 + k, o - 4 + k2, o + k, o - 4 + k2, o + k2, o + k); } }
  const g = solidGeo(P, C, I); g.computeVertexNormals(); return g;
}
// A round lollipop with a twisted pattern.
function swirl(R, cs) {
  const n = HI ? 48 : 24, m = HI ? 9 : 5, P = [], C = [];
  const at = (i, j) => { const r = j / m, t = (i / n + r * .42) * Math.PI * 2; return [Math.cos(t) * r * R, Math.sqrt(1 - r * r * .96) * R * .26, Math.sin(t) * r * R]; };
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const c = col(cs[Math.floor(i / n * cs.length * 3) % cs.length]); P.push(...at(i, j), ...at(i + 1, j + 1), ...at(i, j + 1), ...at(i, j), ...at(i + 1, j), ...at(i + 1, j + 1)); for (let q = 0; q < 6; q++) C.push(c.r, c.g, c.b); }
  const g = solidGeo(P, C, [...Array(P.length / 3).keys()]); g.computeVertexNormals(); return g;
}
// A cut gem, 1 tall, pointed at both ends.
const shard = (() => { const P = [], ring = [0, 1, 2, 3, 4].map(i => [Math.cos(i * 1.2566), .12, Math.sin(i * 1.2566)]); for (let i = 0; i < 5; i++) { const a = ring[i], b = ring[(i + 1) % 5]; P.push(0, .5, 0, ...b, ...a, 0, -.5, 0, ...a, ...b); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); g.computeVertexNormals(); return g; })();

const RECIPES = {
  tulip: { leaf: 'long', make(h) { const o = { cup: .55, shape: 'drop', c0: '#ffb53c', c1: '#ef2f3f', rim: .2, ao: .12, loose: .4 };
    layers(h, [{ n: 3, len: .24, wid: .2, tilt: 26, bend: 92, ...o, off: 0 }, { n: 3, len: .24, wid: .195, tilt: 34, bend: 76, ...o, off: 1.047, c1: '#ff5055' }]); h.threads(5, .03, .12, '#f5e07a', '#3a2140'); } },
  crocus: { stem: .3, leaf: 'long', make(h) { const o = { cup: .5, shape: 'drop', c0: '#efe2ff', c1: '#8749dd', vein: .28, loose: .6 };
    layers(h, [{ n: 3, len: .21, wid: .12, tilt: 36, bend: 44, ...o, off: 0 }, { n: 3, len: .205, wid: .115, tilt: 54, bend: 30, ...o, off: 1.047, c1: '#a06cf0' }]); h.threads(4, .02, .15, '#ffb31a', '#ff8a00', .012); } },
  poppy: { lean: FACE * .75, make(h) { const o = { cup: .3, shape: 'fan', ruf: .09, c0: '#3d0a14', c1: '#ff3a2c', rim: .1 };
    layers(h, [{ n: 2, len: .2, wid: .27, tilt: 14, bend: 44, ...o, off: 0 }, { n: 2, len: .195, wid: .26, tilt: 18, bend: 44, ...o, off: 1.571 }, { n: 4, len: .15, wid: .17, tilt: 34, bend: 40, ...o, off: .78, c1: '#f2281e' }]);
    h.ball(0, .035, 0, .036, '#4d6b2f', 1.1); h.threads(22, .048, .066, '#1d1226', '#1d1226', .009); } },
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
    h.ball(0, .022, 0, .04, '#3c1a14', .3); h.seeds(46, .05, .028, .0072, ['#6b2c1a', '#ffd24a', '#ffe48a'], .3); sepals(h, .12, 9); } },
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
    h.ball(0, .032, 0, .032, '#17122e', .7); h.threads(26, .068, .04, '#2a2350', '#17122e', .0085); } },
  mum: { lean: FACE * .5, make(h) { [[19, -6, .185], [18, 10, .175], [16, 26, .16], [14, 42, .14], [11, 58, .12], [8, 74, .1]].forEach(([n, tilt, len], i) =>
    h.ring(n, { len, wid: .04, tilt, bend: 30, off: i * .3, y: i * .006, seg: 5, cup: .7, shape: 'strap', c0: '#dd940a', c1: i > 3 ? '#ffe96b' : '#ffd43a' })); } },
  lily: { lean: FACE * 1.2, make(h) { const o = { cup: .3, shape: 'point', bend: -96, seg: 9, loose: .5 };
    h.ring(3, { len: .28, wid: .11, tilt: 60, ...o, c0: '#c3e08a', c1: '#ffffff' }); h.ring(3, { len: .275, wid: .13, tilt: 56, ...o, off: 1.047, c0: '#ff8fb8', c1: '#fff6fa', vein: .16 });
    h.threads(6, .075, .17, '#cfe8a0', '#b5451a', .015); h.put(rod, M4(0, .1, 0, 0, 0, 0, .006, .2, .006), '#cfe8a0'); h.ball(0, .2, 0, .012, '#8a5fa8', .7); } },
  ranunculus: { make(h) { shells(h, [[1, .012, .1, 0, .97], [3, .025, .106, 0, 1.35], [4, .039, .112, 0, 1.35], [5, .053, .116, .002, 1.35], [5, .067, .118, .004, 1.35], [6, .082, .117, .008, 1.35], [6, .097, .111, .014, 1.35], [7, .111, .1, .024, 1.35], [7, .124, .082, .038, 1.35]], i => [i < 2 ? '#c9b04a' : '#f07a35', i < 2 ? '#ff9d4d' : i < 6 ? '#ffae70' : '#ffc79a']); } },
  hydrangea: { thick: 1.5, leaf: 'wide', make(h) {
    const fl = ['#5b86ee', '#7aa3ff', '#9a93ff', '#8ec5ff', '#b8a4ff'].map(c => floret(b => { b.ring(4, { len: .043, wid: .046, tilt: 8, bend: 10, seg: HI ? 4 : 2, shape: 'drop', c0: '#e9f0ff', c1: c }); if (HI) b.put(bead, M4(0, .005, 0, 0, 0, 0, .006), '#f5f2c0'); }));
    h.ball(0, .06, 0, .12, '#4469bd', .8); const N = HI ? 72 : 44;
    for (let i = 0; i < N; i++) { const t = (i + .5) / N, ph = Math.acos(1 - 1.6 * t), a = i * GA, n = new T.Vector3(Math.sin(ph) * Math.cos(a), Math.cos(ph), Math.sin(ph) * Math.sin(a)), r = 1 + wob(i) * .05;
      h.put(fl[i * 3 % 5], new T.Matrix4().compose(new T.Vector3(n.x * .148 * r, .06 + n.y * .12 * r, n.z * .148 * r), new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), n).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), i)), new T.Vector3().setScalar(HI ? 1 : 1.25)), null, 1 + wob(i + 7) * .08); } } },
  peony: { leaf: 'wide', make(h) { shells(h, [[2, .016, .15, 0, 1.2], [4, .036, .16, .002, 1.4], [5, .058, .166, .004, 1.4], [6, .082, .168, .008, 1.4], [6, .108, .164, .014, 1.4], [6, .136, .15, .024, 1.4], [6, .16, .122, .045, 1.4]], i => [['#b81f5e', '#c02565', '#c92c6d', '#d03374', '#d63a7b', '#dd4a88', '#e35a94'][i], ['#ff5f9b', '#ff6ca4', '#ff7aad', '#ff8cb8', '#ff9cc3', '#ffaace', '#ffbcd8'][i]], { ruf: .006, base: .35, rim: .4 }); } },
  calla: { leaf: 'wide', make(h) {
    const P = [], C = [], I = [], n = HI ? 26 : 12, m = HI ? 10 : 5, a = col('#b9d98a'), b = col('#fffdf6');
    for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) {
      const t = j / m, an = (i / n - .5) * 6.6, tip = Math.max(0, Math.cos(an * .955)), r = .013 + .1 * t ** 2 + tip ** 3 * .075 * t ** 4 + (i / n) * .006, curl = t ** 6 * .025;
      P.push(Math.cos(an) * r, .21 * t + tip ** 2 * .07 * t ** 3 - (1 - tip) * .045 * t ** 3 - curl, Math.sin(an) * r); const k = 1 - .2 * (1 - t);
      C.push(mix(a.r, b.r, t ** .7) * k, mix(a.g, b.g, t ** .7) * k, mix(a.b, b.b, t ** .7) * k); if (j && i) { const q = j * (n + 1) + i; I.push(q - n - 2, q - 1, q - n - 1, q - n - 1, q - 1, q); }
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('color', new T.BufferAttribute(new Float32Array(C), 3)); g.setIndex(I); g.computeVertexNormals();
    h.put(g, M4(0, 0, 0, .3, -.8)); h.put(HI ? ball : ballFar, M4(-.035, .158, .034, .3, -.8, 0, .0125, .056, .0125), '#ffc21a'); } },
  dahlia: { lean: FACE * .5, make(h) { [[16, -4, .21], [15, 12, .2], [14, 28, .18], [12, 44, .155], [10, 60, .125], [7, 76, .1]].forEach(([n, tilt, len], i) =>
    h.ring(n, { len, wid: .068 - i * .004, tilt, bend: 16, cup: .95, off: i * .22, y: i * .008, seg: 5, shape: 'point', c0: '#5f0725', c1: ['#ff7f8c', '#fa5b70', '#ea3d58', '#d62a49', '#bd1c3d', '#a01233'][i] })); } },
  delphinium: { spike: 1, stem: .36, make(h) {
    const f = floret(b => { b.ring(5, { len: .062, wid: .054, tilt: 16, bend: 12, seg: HI ? 4 : 2, shape: 'drop', c0: '#7fa0ff', c1: '#2f55e6', loose: .5 }); b.ring(3, { len: .022, wid: .02, tilt: 45, y: .004, seg: 2, c0: '#ffffff', c1: '#ffffff' }); });
    const n = HI ? 28 : 20; for (let i = 0; i < n; i++) { const t = i / n, a = i * GA, k = 1 - t * .68, r = .046 * k; h.put(f, M4(Math.cos(a) * r, t * .38, Math.sin(a) * r, 0, -a, -1.25 + t * .3, k * 1.08), null, 1 + wob(i) * .1); } h.ball(0, .2, 0, .012, '#5d9b4e', 17); } },
  orchid: { leaf: 'wide', stem: .4, make(h) { // blooms along an arching stem, each on its own little stalk, with buds at the end
    const arch = [[0, -.02, 0], [0, .08, .004], [0, .17, .02], [.004, .245, .062], [.02, .295, .12], [.05, .315, .18], [.088, .3, .23]]; for (let i = 1; i < arch.length; i++) { link(h, arch[i - 1], arch[i], .0098 - i * .0007, '#6fa04a'); dotAt(h, arch[i], .0098 - i * .0007, '#6fa04a'); }
    const one = floret(b => {
      b.ring(3, { len: .125, wid: .078, tilt: 4, bend: -10, cup: .2, shape: 'round', off: Math.PI / 2, fine: true, c0: '#fff4ff', c1: '#d77cf0', vein: .18, loose: 0 });
      const side = petal({ len: .135, wid: .165, tilt: 9, bend: -14, cup: .12, shape: 'drop', c0: '#fffaff', c1: '#c04be2', vein: .2, rim: .2 }); b.put(side, M4(0, .008, 0, 0, .2)); b.put(side, M4(0, .008, 0, 0, Math.PI - .2));
      b.put(petal({ len: .075, wid: .062, tilt: 48, bend: -92, cup: .7, shape: 'fan', c0: '#ffd02e', c1: '#9a1fc0', fine: true }), M4(0, .01, .004, 0, -Math.PI / 2)); for (const s of [-1, 1]) b.put(petal({ len: .044, wid: .04, tilt: 66, bend: -10, cup: .6, c0: '#ffe27a', c1: '#a02fd0', fine: true }), M4(0, .012, 0, 0, -Math.PI / 2 + s * .95)); egg(b, [0, .026, -.004], [.011, .017, .014], '#fff0f8'); dotAt(b, [0, .04, .002], .0075, '#ffd84a'); });
    for (const [x, y, z, k, from, ry, rz] of [[-.075, .05, .085, 1.06, 1, -.3, .1], [.085, .135, .1, 1, 2, .32, -.12], [-.068, .222, .135, .84, 3, -.3, .1]]) { link(h, arch[from], [x * .9, y, z - .012], .0055, '#86b45c'); h.put(one, M4(x, y, z, 1.24, ry, rz, k)); }
    for (const [i, q] of [[4, .024], [5, .021], [6, .017]]) { const [x, y, z] = arch[i], sx = i === 4 ? .04 : i === 5 ? -.03 : 0; link(h, arch[i], [x + sx, y - .024, z + .012], .0045, '#86b45c'); egg(h, [x + sx, y - .038, z + .018], [q * .8, q, q * .85], i === 6 ? '#b9d98a' : '#dba0ea'); } } },
  paradise: { thick: 1.7, leaf: 'wide', make(h) { // a long beak with a fan of orange sails and a blue tongue
    const g = M4(0, 0, 0, 0, -.5), put = (geo, m) => h.put(geo, g.clone().multiply(m)); put(blade(.13, .05, .046, '#4f9a55', '#5aa35a', -34), M4(-.052, -.028, 0, 0, 0, .72));
    put(blade(.36, .064, .052, '#4f9a55', '#c9503f', 11, '#ff8a5a'), M4(-.045, .022, 0, 0, 0, .1));
    [[56, .235, .16], [73, .27, -.2], [90, .29, .1], [107, .27, -.13], [124, .225, .2]].forEach(([a, len, y], i) => put(blade(len, .052, .02, '#ff5a00', '#ff8a12', i < 2 ? -16 : 16, '#ffc531'), M4(.012 - i * .012, .032, (i % 2 - .5) * .012, 0, y, a * D)));
    put(blade(.25, .034, .02, '#2331c4', '#3f5cf0', -8, '#7f9bff'), M4(.02, .036, 0, 0, .05, 40 * D)); put(blade(.1, .058, .016, '#2331c4', '#4f6cff', 0, '#8fa8ff'), M4(.135, .128, 0, 0, .05, 36 * D)); } },
  bluepoppy: { lean: FACE, make(h) { const o = { cup: .3, shape: 'fan', ruf: .09, c0: '#6a4be0' }; layers(h, [
    { n: 4, len: .22, wid: .26, tilt: 6, bend: 36, c1: '#2fb4ff', ...o }, { n: 4, len: .19, wid: .21, tilt: 22, bend: 36, off: .78, c1: '#6fd4ff', ...o }]); h.ball(0, .04, 0, .025, '#a5d65a', 1.4); h.threads(30, .07, .06, '#ffe08a', '#ffb20f', .0095); } },
  lotus: { thick: 1.5, make(h) { const o = { cup: .6, shape: 'point', seg: 8, vein: .16, c0: '#fff3dc' }; [[9, 4, .25, '#ff86b6'], [9, 24, .235, '#ff9bc4'], [8, 42, .215, '#ffb0d0'], [7, 58, .19, '#ffc6dc']].forEach(([n, tilt, len, c1], i) =>
    h.ring(n, { len, wid: .115 - i * .006, tilt, bend: 44, off: i * .37, c1, ...o })); h.put(new T.CylinderGeometry(.045, .026, .07, 14), M4(0, .05, 0), '#e8d24a'); h.seeds(11, .036, .088, .0065, ['#7f9c2f'], 0); h.threads(26, .062, .07, '#ffe58a', '#ffc21f', .008); } },
  protea: { thick: 1.8, leaf: 'wide', make(h) { const o = { cup: .7, shape: 'point', rim: .45 }; [[13, 26, .235, '#f4527f'], [13, 40, .235, '#ff6f97'], [12, 54, .23, '#ff8cad'], [11, 66, .215, '#ffa9c1']].forEach(([n, tilt, len, c1], i) =>
    h.ring(n, { len, wid: .068, tilt, bend: 28, off: i * .25, c0: '#86a05c', c1, ...o })); h.ball(0, .085, 0, .066, '#d98a9f', 1.25); h.seeds(80, .068, .115, .009, ['#8e3b5a', '#c9607f', '#f2a7b8'], 1); } },
  blackrose: { make: roseOf('#0b0309', '#2a0c22', '#5c2348', { rim: .12 }) },
  daisy: { lean: FACE * 1.1, make(h) { const o = { shape: 'strap', vein: .06, ao: .16 }; layers(h, [
    { n: 17, len: .185, wid: .068, r: .03, tilt: -2, bend: 14, c0: '#f3e7c4', c1: '#ffffff', ...o }, { n: 16, len: .17, wid: .062, r: .03, tilt: 9, bend: 14, y: .008, c0: '#fff2d0', c1: '#ffffff', ...o }]);
    h.ball(0, .008, 0, .056, '#e89c08', .5); h.seeds(90, .058, .022, .0078, ['#ffd843', '#ffc51f', '#f7ab0a'], .35); sepals(h, .1, 10); } },

  // ----- floor 4: cottage garden -----
  buttercup: { lean: FACE * .8, make(h) { const o = { cup: .55, shape: 'drop', c0: '#f2a900', c1: '#ffe81f', rim: .35, ao: .2, vein: .05, loose: .5 };
    layers(h, [{ n: 5, len: .185, wid: .175, tilt: 14, bend: 48, ...o }, { n: 5, len: .165, wid: .15, tilt: 26, bend: 46, ...o, off: .63 }]); h.ball(0, .03, 0, .026, '#9cc63a', 1); h.threads(20, .05, .055, '#ffd21f', '#ffb300', .011); sepals(h, .08); } },
  forgetme: { leaf: 'wide', make(h) {
    const f = floret(b => { b.ring(5, { len: .056, wid: .056, tilt: 6, bend: 12, seg: HI ? 4 : 2, shape: 'drop', c0: '#d9f0ff', c1: '#3f9dff', loose: .4, ao: .05 }); b.ball(0, .004, 0, .0125, '#ffd21f', .6); });
    h.ball(0, .03, 0, .06, '#4f9b48', .7); dome(h, f, HI ? 19 : 13, .115, .03, HI ? 1.05 : 1.2, 1.2); } },
  pansy: { lean: FACE * 1.7, make(h) { const o = { ruf: .05, rim: .12, cup: .15, shape: 'fan', seg: 7 };
    const at = (a, q, y = 0) => h.put(petal({ ...o, ...q }), M4(0, y, 0, 0, a)), U = Math.PI / 2; // +z is down once the face leans forward
    for (const s of [-1, 1]) at(U + s * .52, { len: .19, wid: .19, tilt: 3, bend: 8, c0: '#4a1c96', c1: '#8e4fe8' });
    for (const s of [-1, 1]) { at(-U + s * 1.3, { len: .17, wid: .17, tilt: 7, bend: 8, c0: '#2b0d57', c1: '#ffd83d', vein: .1 }, .008); at(-U + s * 1.3, { len: .085, wid: .1, tilt: 12, bend: 4, c0: '#1d083f', c1: '#5a22a8' }, .013); }
    at(-U, { len: .19, wid: .24, tilt: 8, bend: 8, notch: .1, c0: '#2b0d57', c1: '#ffe14a' }, .012); at(-U, { len: .1, wid: .13, tilt: 13, bend: 4, c0: '#1d083f', c1: '#5a22a8' }, .018); h.ball(0, .03, 0, .018, '#ffb300', .7); } },
  cornflower: { lean: FACE * .6, make(h) {
    const f = floret(b => b.ring(1, { len: .15, wid: .1, tilt: 0, bend: 26, cup: .7, shape: 'fan', frill: .2, seg: 5, c0: '#1f3fc4', c1: '#4f8cff', rim: .25, loose: 0 }));
    for (const [n, t, y, k, off] of [[11, .22, 0, 1.12, 0], [9, .62, .012, .95, .3], [6, 1, .02, .75, .1]]) for (let i = 0; i < n; i++) h.put(f, M4(0, y, 0, 0, off + i / n * 6.283, t, k), null, 1 + wob(i + n) * .1);
    h.threads(16, .04, .1, '#6a35c9', '#c07bff', .011); h.ball(0, -.03, 0, .04, '#4f8f45', 1.3); h.seeds(24, .042, -.03, .008, ['#6fb05a', '#3b7a3a'], 0); } },
  zinnia: { lean: FACE * .7, make(h) { const o = { shape: 'strap', cup: .3, vein: .16, rim: .2, c0: '#a3001f' };
    layers(h, [{ n: 13, len: .2, wid: .085, tilt: -4, bend: 12, c1: '#ff3355', ...o }, { n: 12, len: .175, wid: .08, tilt: 9, bend: 14, y: .012, c1: '#ff4a66', ...o }, { n: 10, len: .145, wid: .072, tilt: 23, bend: 16, y: .022, c1: '#ff6178', ...o }, { n: 8, len: .11, wid: .062, tilt: 38, bend: 18, y: .03, c1: '#ff7c8d', ...o }]);
    h.ball(0, .035, 0, .042, '#7a1420', .8); h.ring(8, { len: .036, wid: .028, tilt: 30, bend: -20, r: .034, y: .055, seg: 3, c0: '#ffb300', c1: '#ffe94a' }); h.seeds(20, .032, .062, .008, ['#ffd23f', '#ff9d00'], .3); } },
  petunia: { lean: FACE * 1.1, make(h) {
    h.ring(5, { len: .22, wid: .225, tilt: 48, bend: -52, cup: .1, ruf: .07, shape: 'fan', notch: .06, c0: '#3d1285', c1: '#9a3ff0', rim: .1, loose: .3 });
    h.ring(5, { len: .185, wid: .052, tilt: 54, bend: -50, cup: 0, y: .011, shape: 'thin', c0: '#ffffff', c1: '#ffffff', ao: .1, loose: 0 }); h.ball(0, .035, 0, .024, '#ffe27a', 1); h.ball(0, -.01, 0, .03, '#5d9b4e', 1.4); } },
  snapdragon: { spike: 1, stem: .33, make(h) { // little faces up the stem: two petals up, three down and a yellow mouth, then buds
    // One bloom looks along +y, with +x as its top. The petals are dark in the middle with a light edge, so each bloom stands out from the next.
    const cols = [['#e8431f', '#ff9d5c'], ['#f05a1a', '#ffb163'], ['#f57a1c', '#ffc877']].map(([a, c]) => floret(b => {
      const o = { shape: 'round', seg: 4, c0: a, c1: c, rim: .34, vein: .05, ao: .3, fine: ULTRA }, top = petal({ len: .088, wid: .092, tilt: 42, bend: -66, cup: .22, ...o }), low = petal({ len: .074, wid: .08, tilt: 12, bend: -62, cup: .2, ...o });
      for (const q of [-.46, .46]) b.put(top, M4(-.004, 0, 0, 0, q)); for (const q of [-1.02, 1.02, 0]) b.put(low, M4(-.006, q ? 0 : .004, 0, 0, Math.PI + q, 0, q ? .92 : 1.04));
      b.put(HI ? bead : beadFar, M4(0, -.022, 0, 0, 0, 0, .024, .05, .024), a); b.put(HI ? ballFar : beadFar, M4(-.012, .014, 0, 0, 0, 0, .019, .017, .028), '#ffd93a'); if (ULTRA) for (const z of [-.012, .012]) b.put(ballFar, M4(-.017, .024, z, 0, 0, 0, .012, .009, .0115), '#ffee8a'); }));
    const n = HI ? 17 : 13, Y = new T.Vector3(), X = new T.Vector3(), Z = new T.Vector3(), up = new T.Vector3(0, 1, 0);
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1), a = i * GA, k = (HI ? .98 : 1.05) * (1 - t * .56), q = .012 + .05 * k; Y.set(Math.cos(a), -.05 + t * .7, Math.sin(a)).normalize(); Z.crossVectors(up, Y).normalize(); X.crossVectors(Y, Z);
      h.put(cols[Math.min(2, Math.floor(t * 3))], new T.Matrix4().makeBasis(X, Y, Z.negate()).scale(new T.Vector3(k, k, k)).setPosition(Math.cos(a) * q, t ** .92 * .3, Math.sin(a) * q), null, 1 + wob(i) * .04);
    }
    link(h, [0, -.03, 0], [0, .4, 0], .0085, '#5c9a50');
    for (let i = 0; i < 11; i++) { const t = i / 10, a = i * GA + 1, r = .019 * (1 - t * .9), q = .0165 - t * .0085; egg(h, [Math.cos(a) * r, .33 + t * .09, Math.sin(a) * r], [q * .78, q * 1.35, q * .78], t < .28 ? '#ffb163' : t < .5 ? '#e3d264' : '#9fc654'); } } },
  foxglove: { spike: 1, stem: .32, leaf: 'wide', make(h) {
    const bell = floret(b => { b.ring(5, { len: .115, wid: .062, tilt: 62, bend: 30, cup: .5, seg: HI ? 5 : 2, shape: 'strap', c0: '#c2338f', c1: '#ff8fd0', loose: 0, ao: .1 }); b.ring(5, { len: .034, wid: .055, tilt: 40, bend: -60, r: .02, y: .102, seg: HI ? 3 : 1, c0: '#ff9fd6', c1: '#ffe0f2', loose: 0, ao: 0 }); if (HI) for (let i = 0; i < 5; i++) b.put(bead, M4(.031 + (i % 2) * .008, .117, (i - 2) * .012, 0, 0, 0, .005), '#7a1050'); });
    const n = HI ? 21 : 17; for (let i = 0; i < n; i++) { const t = i / n, a = i * GA, k = 1.08 - t * .64; h.put(bell, M4(Math.cos(a) * .022, .05 + t * .36, Math.sin(a) * .022, 0, -a, -2.05 + t * .55, k), null, 1 + wob(i) * .06); }
    h.put(rod, M4(0, .21, 0, 0, 0, 0, .009, .44, .009), '#5c9a50'); h.ball(0, .435, 0, .014, '#a9d06a', 1.8); } },
  camellia: { leaf: 'wide', lean: FACE * .5, make(h) { const o = { shape: 'round', cup: .3, rim: .28, vein: .05, ao: .4, loose: .25, c0: '#a80f2c' };
    [[8, 0, .2, .15], [8, 13, .18, .14], [7, 26, .158, .125], [7, 39, .135, .108], [6, 52, .112, .09]].forEach(([n, tilt, len, wid], i) => h.ring(n, { len, wid, tilt, bend: 20, off: i * .4, y: i * .009, seg: 5, c1: ['#ff4a5f', '#fa4259', '#f33a52', '#ea334b', '#e02d45', '#d4273f', '#c62138'][i], ...o })); shells(h, [[1, .012, .09, 0, .97], [3, .025, .092, .002, 1.3], [4, .041, .09, .006, 1.3]], () => ['#8c0a24', '#dc2c48'], { y: .036, rim: .2 }); } },
  magnolia: { leaf: 'wide', thick: 1.7, make(h) { const o = { cup: .5, shape: 'drop', seg: 8, vein: .1, rim: .1, ao: .12, loose: .5 };
    layers(h, [{ n: 6, len: .27, wid: .165, tilt: 8, bend: 58, c0: '#e0569b', c1: '#fff7fa', ...o }, { n: 5, len: .26, wid: .16, tilt: 36, bend: 50, c0: '#e6669f', c1: '#ffffff', ...o }, { n: 3, len: .235, wid: .14, tilt: 58, bend: 40, c0: '#ea78aa', c1: '#ffffff', ...o }]);
    h.ball(0, .06, 0, .026, '#a7c957', 2); h.seeds(24, .03, .02, .009, ['#e2557f', '#c13a68'], .4); } },

  // ----- floor 5: tropical -----
  hibiscus: { lean: FACE * 1.2, leaf: 'wide', make(h) { h.ring(5, { len: .25, wid: .23, tilt: 14, bend: 6, cup: .1, ruf: .085, shape: 'fan', c0: '#7d0020', c1: '#ff3b4e', vein: .2, rim: .14, loose: .4 }); h.ring(5, { len: .1, wid: .1, tilt: 20, bend: 4, y: .008, shape: 'drop', c0: '#3f0012', c1: '#a0082c', loose: .2 });
    h.put(rod, M4(0, .12, 0, 0, 0, -.12, .009, .25, .009), '#ffd0d6'); const n = HI ? 22 : 8; for (let i = 0; i < n; i++) { const t = i / n, a = i * GA; h.put(HI ? bead : beadFar, M4(.006 + t * .02 + Math.cos(a) * .02, .13 + t * .11, Math.sin(a) * .02, 0, 0, 0, HI ? .0095 : .014), '#ffd21f'); } for (let i = 0; i < 4; i++) h.ball(.03 + Math.cos(i * 1.57) * .014, .262, Math.sin(i * 1.57) * .014, .0085, '#c4001f'); } },
  plumeria: { lean: FACE * 1.1, leaf: 'wide', make(h) { const g = petal({ len: .23, wid: .15, tilt: 14, bend: 10, cup: .35, shape: 'drop', c0: '#ffb400', c1: '#ffffff', vein: .02, rim: .3, ao: .02, seg: 8 }), y = petal({ len: .115, wid: .075, tilt: 17, bend: 8, cup: .3, shape: 'drop', c0: '#ff9d00', c1: '#ffe45a', vein: 0, ao: 0 });
    for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; h.put(g, M4(0, 0, 0, 0, a).multiply(M4(.004, .004, 0, .34, 0, 0))); h.put(y, M4(0, .008, 0, 0, a).multiply(M4(.004, .004, 0, .34, 0, 0))); } h.ball(0, -.02, 0, .022, '#8fbf5a', 1.8); } },
  anthurium: { lean: FACE * 1.35, leaf: 'wide', thick: 1.3, make(h) { h.put(heart(.3, '#c4001f', '#ff3048', -.12), M4(0, 0, .16, 0, Math.PI / 2)); for (let i = 0; i < (HI ? 9 : 4); i++) { const n = HI ? 9 : 4, t = i / (n - 1); h.ball(0, .035 + t * .15, .05 - t * .05, (HI ? .019 : .024) * (1 - t * .35), t > .6 ? '#ffe98a' : '#ffc61a', 1.1); } } },
  bougain: { leaf: 'wide', make(h) {
    const cols = ['#ff2f9e', '#f0208c', '#ff55b4'].map(c => floret(b => { b.ring(3, { len: .098, wid: .092, tilt: 40, bend: 6, cup: .35, seg: HI ? 5 : 2, shape: 'point', c0: '#ffa3d6', c1: c, vein: .22, rim: .1, loose: .5 }); b.ring(HI ? 5 : 3, { len: .022, wid: .018, tilt: 20, y: .062, seg: 2, c0: '#fff6d8', c1: '#ffffff', loose: 0 }); if (HI) b.put(rod, M4(0, .03, 0, 0, 0, 0, .004, .06, .004), '#ffc6e4'); }));
    h.ball(0, .015, 0, .05, '#e0208a', .9); dome(h, cols, HI ? 20 : 15, .088, .015, 1.12, 1.55); } },
  bromeliad: { thick: 2, leaf: 'long', stem: .4, make(h) { const o = { cup: 1, shape: 'point', seg: 7, rim: .1, ao: .2, vein: .14 };
    [[8, 4, .24, '#ff7a1a'], [8, 22, .225, '#ff6414'], [7, 40, .205, '#ff4a1a'], [6, 57, .185, '#f5361f'], [5, 73, .165, '#e82a24']].forEach(([n, tilt, len, c0], i) => h.ring(n, { len, wid: .07 - i * .004, tilt, bend: 22, off: i * .42, y: i * .016, c0, c1: '#ffd52e', ...o })); h.ball(0, .13, 0, .026, '#ffd52e', 2.2); h.seeds(10, .03, .15, .012, ['#7a3bd0', '#a566ff'], 1); } },
  tigerlily: { lean: FACE * 1.3, make(h) { const o = { cup: .25, shape: 'point', bend: -118, tilt: 62, seg: 9, loose: .3, c0: '#ffb01f', c1: '#ff5a0a', vein: .1 }; h.ring(3, { len: .29, wid: .115, ...o }); h.ring(3, { len: .285, wid: .13, off: 1.047, ...o });
    if (HI) for (let i = 0; i < 6; i++) for (let k = 0; k < 7; k++) { const t = .22 + k * .072, tt = (62 - 118 * t / 2) * D, r = Math.cos(tt) * .288 * t, y = Math.sin(tt) * .288 * t + .006, a = i * 1.047 + (wob(i * 7 + k) * .16) * (1 - t * .4); h.put(bead, M4(Math.cos(a) * r, y, Math.sin(a) * r, 0, 0, 0, .0065, .004, .0065), '#5c1406'); }
    h.threads(6, .085, .18, '#ffd9a0', '#8a2a10', .015); h.put(rod, M4(0, .11, 0, 0, 0, 0, .006, .22, .006), '#ffd9a0'); h.ball(0, .222, 0, .012, '#c94a1a', .7); } },
  fuchsia: { stem: .56, make(h) {
    const one = floret(b => { b.ball(0, .01, 0, .017, '#c4145c', 2); b.ring(4, { len: .125, wid: .056, tilt: 30, bend: -52, y: .035, seg: HI ? 6 : 3, shape: 'point', c0: '#e0186c', c1: '#ff5fa0', loose: .2 }); b.ring(6, { len: .1, wid: .085, tilt: 66, bend: 18, cup: .6, y: .035, seg: HI ? 5 : 2, shape: 'drop', c0: '#4b1fb0', c1: '#9a55f5', loose: .3 }); b.threads(6, .02, .19, '#ff8fc0', '#ffd6e8', .008); });
    [[0, .2, 1.12], [2.2, .155, 1], [4.3, .175, .92]].forEach(([a, R, k], i) => { const x = Math.cos(a) * R * .62, z = Math.sin(a) * R * .62, y = -.02 - i * .025; h.put(one, M4(x, y, z, 0, -a, Math.PI - .12, k)); link(h, [0, .015, 0], [x * .6, .035, z * .6], .005, '#5c9a50'); link(h, [x * .6, .035, z * .6], [x, y + .01, z], .0045, '#5c9a50'); }); h.ball(0, .015, 0, .014, '#5c9a50'); } },
  waterlily: { thick: 1.6, lean: FACE * .4, make(h) { const o = { cup: .55, shape: 'point', seg: 7, vein: .12, c0: '#eaf6ff', loose: .5, ao: .1 }; [[10, -2, .25, '#2f7dff'], [10, 16, .235, '#4a92ff'], [9, 34, .21, '#6daaff'], [8, 51, .18, '#92c3ff']].forEach(([n, tilt, len, c1], i) => h.ring(n, { len, wid: .085 - i * .004, tilt, bend: 26, off: i * .31, y: i * .006, c1, ...o }));
    h.ball(0, .03, 0, .04, '#ffc61a', .8); h.threads(26, .062, .085, '#ffc61a', '#ffe45a', .0115); } },
  heliconia: { spike: 1, thick: 1.6, stem: .3, leaf: 'wide', make(h) { // bracts like little boats, left and right up the stem
    for (let i = 0; i < 7; i++) { const s = i % 2 ? Math.PI : 0, k = 1.1 - i * .095, y = i * .056, m = M4(0, y, 0, 0, s - .35 + wob(i) * .08); h.put(blade(.2, .082, .058, '#e0231c', '#f4402a', 26, '#ffc21f'), m.clone().multiply(M4(-.018, 0, 0, 0, 0, .3, k))); h.put(blade(.165, .02, .03, '#ffd23f', '#ffe45a', 26, '#7fc94a'), m.clone().multiply(M4(0, .042 * k, 0, 0, 0, .34, k))); link(h, [0, y - .03, 0], [0, y + .05, 0], .0145 - i * .001, '#d92a20'); }
    h.put(blade(.11, .034, .03, '#e8331f', '#ff6a2a', 0, '#ffd23f'), M4(0, .375, 0, 0, 0, 1.5)); } },
  passion: { lean: FACE * 1.1, make(h) { layers(h, [{ n: 5, len: .23, wid: .095, tilt: 0, bend: 8, shape: 'strap', c0: '#cfe6b0', c1: '#f3e8ff', loose: .3 }, { n: 5, len: .225, wid: .09, tilt: 5, bend: 8, off: .628, y: .005, shape: 'strap', c0: '#d8c2ff', c1: '#ffffff', loose: .3 }]);
    const n = HI ? 44 : 18; for (let i = 0; i < n; i++) { const a = i / n * 6.283; for (const [r0, r1, c, y] of [[.03, .085, '#4a148c', .022], [.085, .125, '#ffffff', .024], [.125, .172, '#5b4bff', .03]]) { if (!HI && r0 === .085) continue; const m = (r0 + r1) / 2; h.put(rod, M4(Math.cos(a) * m, y, Math.sin(a) * m, 0, -a, Math.PI / 2, HI ? .0038 : .008, r1 - r0, HI ? .0038 : .008), c); } }
    h.ball(0, .022, 0, .034, '#3b0f6e', .5); h.put(rod, M4(0, .05, 0, 0, 0, 0, .008, .07, .008), '#b9d86a'); h.ball(0, .095, 0, .018, '#b9d86a', 1.1); for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; h.ball(Math.cos(a) * .05, .078, Math.sin(a) * .05, .017, '#ffd21f', .5); h.put(rod, M4(Math.cos(a) * .025, .08, Math.sin(a) * .025, 0, -a, Math.PI / 2, .0045, .05, .0045), '#b9d86a'); } for (let i = 0; i < 3; i++) { const a = i * 2.094 + .5; h.ball(Math.cos(a) * .036, .122, Math.sin(a) * .036, .013, '#7a1fa8'); h.put(rod, M4(Math.cos(a) * .018, .112, Math.sin(a) * .018, 0, -a, Math.PI / 2 - .3, .004, .04, .004), '#7a1fa8'); } } },

  // ----- floor 6: magic -----
  star: { lean: FACE * 1.5, make(h) { h.put(starGeo(.25, .115, .055, '#ffb300', '#fff06a'), M4(0, .02, 0, 0, Math.PI / 2)); h.ring(10, { len: .2, wid: .06, tilt: -4, bend: 6, off: .314, y: -.012, shape: 'point', c0: '#ff8a00', c1: '#ffe9a8' }); h.ball(0, .068, 0, .034, '#ffffff', .6); const n = HI ? 10 : 5; for (let i = 0; i < n; i++) { const a = i / n * 6.283 + .314; h.ball(Math.cos(a) * .225, .055 + (i % 2) * .03, Math.sin(a) * .225, .0115, '#fffbe0'); } } },
  moon: { lean: FACE * 1.5, make(h) { layers(h, [{ n: 9, len: .22, wid: .11, tilt: 2, bend: 14, c0: '#2b4fa8', c1: '#bfe0ff', rim: .3 }, { n: 9, len: .18, wid: .095, tilt: 14, bend: 14, y: .008, c0: '#365fc0', c1: '#dcefff', rim: .3 }]); h.put(crescent(.115, .045), M4(0, .062, 0, 0, .5)); for (const [x, z, r] of [[.045, -.01, .014], [.015, .05, .009], [.075, .045, .008]]) h.ball(x, .062, z, r, '#fff6b8'); } },
  heart: { lean: FACE * 1.3, make(h) { const g = heart(.235, '#d40a50', '#ff5f9c', .06), k = heart(.12, '#ffb3d0', '#ffffff', .06); for (let i = 0; i < 4; i++) { h.put(g, M4(0, 0, 0, 0, i * 1.571 + .785, .12)); h.put(k, M4(0, .02, 0, 0, i * 1.571 + .785, .2)); } h.ring(4, { len: .19, wid: .07, tilt: 0, bend: 10, y: -.006, shape: 'point', c0: '#3f8a41', c1: '#8fd06a', loose: 0 }); h.ball(0, .035, 0, .026, '#fff0a0', .8); h.seeds(16, .026, .045, .0075, ['#ffd23f', '#ffb300'], .5); } },
  rainbow: { make(h) { const C = ['#ff2d46', '#ff8a1f', '#ffe11f', '#2fc95a', '#1fa0ff', '#8a45ff']; shells(h, ROSE, (i, q) => [C[(i + q * 2) % 6], C[(i + q * 2) % 6]], { rim: .2 }); sepals(h); } },
  snow: { lean: FACE * 1.5, make(h) { const c = '#e9f8ff', d = '#7fd0ff'; for (let i = 0; i < 6; i++) { const base = M4(0, .02, 0, 0, i / 6 * 6.283); const bar = (x, z, a, len, w) => h.put(shard, base.clone().multiply(M4(x + Math.cos(a) * len / 2, 0, -Math.sin(a) * len / 2 + z, 0, a, -Math.PI / 2, w, len, w)), i % 2 ? c : '#d3f0ff'); bar(.02, 0, 0, .24, .017); for (const [x, l] of [[.085, .085], [.15, .07], [.2, .042]]) for (const s of [-1, 1]) bar(x, 0, s * 1.02, l, .0125); }
    h.ring(12, { len: .15, wid: .055, tilt: 0, bend: 10, y: -.004, shape: 'point', c0: '#2f8fe0', c1: '#a9e2ff' }); h.ring(6, { len: .075, wid: .05, tilt: 24, bend: 12, y: .03, off: .52, shape: 'point', c0: d, c1: '#ffffff' }); h.ball(0, .045, 0, .024, '#ffffff', .8); } },
  fire: { make(h) { const o = { cup: .5, shape: 'point', seg: 9, vein: 0, ao: .05, rim: .05, loose: 1.6 }; layers(h, [{ n: 6, len: .27, wid: .125, tilt: 26, bend: 74, c0: '#c40a00', c1: '#ff5a0a', ...o }, { n: 6, len: .27, wid: .115, tilt: 46, bend: 52, c0: '#ff3a00', c1: '#ff9d0a', ...o }, { n: 5, len: .255, wid: .1, tilt: 62, bend: 36, c0: '#ff7a00', c1: '#ffd21f', ...o }, { n: 4, len: .22, wid: .08, tilt: 76, bend: 20, c0: '#ffb300', c1: '#fff7a8', ...o }]); for (let i = 0; i < 7; i++) h.ball(Math.cos(i * GA) * (.05 + i * .012), .27 + (i % 3) * .035, Math.sin(i * GA) * (.05 + i * .012), .0095, i % 2 ? '#ffe45a' : '#ff8a1f', 1.4); } },
  candy: { lean: FACE * 1.5, make(h) { h.put(swirl(.165, ['#ff3d8b', '#ffffff', '#5fd0ff', '#ffffff']), M4(0, .03, 0)); egg(h, [0, .028, 0], [.165, .036, .165], '#ffd9ea'); h.ring(14, { len: .12, wid: .078, tilt: 6, bend: 10, r: .115, y: .008, ruf: .08, shape: 'fan', c0: '#ff7ab3', c1: '#ffd3e6' }); h.ring(14, { len: .115, wid: .072, tilt: -4, bend: 10, r: .115, y: .004, off: .22, ruf: .08, shape: 'fan', c0: '#5fc4f0', c1: '#cdf0ff' }); } },
  butterfly: { lean: FACE * 1.8, make(h) { const w = (len, wid, a, s, y, c0, c1, shape = 'fan') => h.put(petal({ len, wid, tilt: 14, bend: 6, cup: .1, shape, c0, c1, rim: 0, vein: .2, seg: 7, ao: .1 }), M4(0, y, .012 * s, 0, Math.PI / 2 - s * a));
    for (const s of [-1, 1]) { w(.27, .22, 1.02, s, 0, '#0f2a8a', '#14205a'); w(.24, .18, 1.02, s, .008, '#1f6bff', '#5fd6ff'); w(.2, .17, 2.12, s, -.004, '#0f2a8a', '#14205a', 'drop'); w(.175, .135, 2.12, s, .005, '#7a45ff', '#d79bff', 'drop'); const t = [[.19, 1.02, .02], [.135, 2.12, .016]]; for (const [r, a, q] of t) h.ball(Math.sin(a) * r * s, .055 + r * .06, Math.cos(a) * r * -1, q, '#fff3b0', .35); }
    for (let i = 0; i < 6; i++) h.ball(0, .035, -.06 + i * .026, .0175 - Math.abs(i - 1.5) * .0018, i % 2 ? '#2a2140' : '#4a3a6a'); h.ball(0, .04, -.088, .02, '#2a2140'); for (const s of [-1, 1]) { h.put(rod, M4(.03 * s, .05, -.135, 0, -s * .55, 0).multiply(M4(0, 0, 0, Math.PI / 2 - .15, 0, 0, .0035, .1, .0035)), '#2a2140'); h.ball(.056 * s, .058, -.178, .0095, '#ffd21f'); } } },
  crystal: { make(h) { const sh = (r, tilt, len, wid, a, c) => h.put(shard, M4(0, .01, 0, 0, a).multiply(M4(Math.cos(tilt * D) * (r + len / 2), Math.sin(tilt * D) * (r + len / 2), 0, 0, 0, tilt * D - Math.PI / 2, wid, len, wid)), c); [[8, 14, .22, .034, ['#8a3df0', '#a35bff']], [7, 40, .23, .034, ['#a566ff', '#c08aff']], [5, 63, .24, .033, ['#c79bff', '#e3c8ff']], [1, 90, .27, .038, ['#f3e6ff']]].forEach(([n, t, len, w, cs], i) => { for (let q = 0; q < n; q++) sh(.0, t, len * (1 + wob(q + i * 9) * .1), w, q / n * 6.283 + i * .4, cs[q % cs.length]); }); h.ring(8, { len: .15, wid: .06, tilt: -6, bend: -10, y: -.004, shape: 'point', c0: '#3f1a8a', c1: '#7fe0ff' }); } },
  galaxy: { lean: FACE * 1.2, make(h) { const o = { cup: .28, shape: 'point', seg: 9, loose: .4, vein: -.35, rim: .1, ao: 0 }; h.ring(6, { len: .28, wid: .15, tilt: 34, bend: -58, c0: '#120a3a', c1: '#7a2fd0', ...o }); h.ring(6, { len: .24, wid: .12, tilt: 44, bend: -52, off: .52, y: .008, c0: '#1a0f52', c1: '#ff5fc8', ...o });
    const n = HI ? 46 : 16; for (let i = 0; i < n; i++) { const t = .3 + .55 * ((i * .618) % 1), up = i % 2, tl = up ? 44 : 34, bd = up ? -52 : -58, L = up ? .24 : .28, m = (tl + bd * t / 2) * D, a = (i % 6) * 1.047 + (up ? .52 : 0) + wob(i + 40) * .17; h.put(HI ? bead : beadFar, M4(Math.cos(a) * L * t * Math.cos(m), L * t * Math.sin(m) + .011, Math.sin(a) * L * t * Math.cos(m), 0, 0, 0, (HI ? .0048 : .009) * (1 + (i % 4 === 0))), ['#ffffff', '#ffe98a', '#9fe8ff'][i % 3]); }
    h.ball(0, .035, 0, .03, '#ffe98a', .9); h.threads(8, .06, .11, '#c79bff', '#ffffff', .0125); } },

  // ----- floor 7: ocean. Where the head leans forward, -z is up on its face -----
  coral: { thick: 1.4, make(h) { const grow = (a, d, len, r, k) => { const b = [a[0] + d[0] * len, a[1] + d[1] * len, a[2] + d[2] * len], c = ['#ffb59e', '#ff8a7a', '#ff6464', '#f0454f'][k]; link(h, a, b, r, c); dotAt(h, b, r * (k ? 1.15 : 1.7), k ? c : '#ffe3d6'); if (!k) return; for (let i = 0; i < (k === 3 ? 5 : 2); i++) { const q = k === 3 ? i * 1.257 : Math.atan2(d[2], d[0]) + (i ? .75 : -.75), up = k === 3 ? .75 : .95, l = Math.hypot(1, up); grow(b, [Math.cos(q) / l, up / l, Math.sin(q) / l], len * .82, r * .72, k - 1); } }; grow([0, -.02, 0], [0, 1, 0], .085, .026, 3); } },
  shell: { lean: .12, stem: .46, make(h) { // an open shell with a pearl inside
    const half = floret(b => { b.put(petal({ len: .27, wid: .36, tilt: 6, bend: 34, cup: .22, shape: 'fan', frill: .035, c0: '#e8558a', c1: '#ffd9e4', rim: .35, vein: 0, seg: 8 }), M4(0, 0, 0)); const rib = petal({ len: .245, wid: .017, tilt: 7, bend: 33, cup: 0, shape: 'strap', c0: '#d63f78', c1: '#ffeaf0', vein: 0 }), under = petal({ len: .245, wid: .02, tilt: 5, bend: 34, cup: 0, shape: 'strap', c0: '#c93670', c1: '#ff9dbd', vein: 0 }); for (let k = -3; k <= 3; k++) { const m = M4(0, 0, 0, 0, k * .2); b.put(rib, M4(0, .009 + Math.abs(k) * .0045, 0).multiply(m)); b.put(under, M4(0, -.007 + Math.abs(k) * .004, 0).multiply(m)); } });
    h.put(half, M4(0, .01, -.075, 0, -Math.PI / 2)); h.put(half, M4(0, .02, -.07, 0, -Math.PI / 2).multiply(M4(0, 0, 0, 0, 0, 1.75)).multiply(M4(0, 0, 0, Math.PI))); egg(h, [0, .012, -.078], [.05, .014, .016], '#d63f78'); dotAt(h, [0, .085, .035], .056, '#fffaf6'); dotAt(h, [.018, .118, .072], .011, '#ffffff'); face(h, [0, .1, .088], .02); } },
  pearl: { lean: FACE * .5, thick: 1.4, make(h) { const o = { cup: .55, shape: 'drop', seg: 7, rim: .3, ao: .15, loose: .4 }; layers(h, [{ n: 7, len: .25, wid: .15, tilt: 4, bend: 46, c0: '#7fb6e8', c1: '#f4fbff', ...o }, { n: 6, len: .22, wid: .135, tilt: 26, bend: 44, c0: '#b59be8', c1: '#fdf6ff', ...o }]); dotAt(h, [0, .085, 0], .068, '#fff8fb'); dotAt(h, [.02, .138, .024], .014, '#ffffff'); h.ring(12, { len: .06, wid: .022, tilt: 30, bend: 20, r: .045, y: .02, shape: 'point', c0: '#ffd34d', c1: '#fff0b0' }); } },
  starfish: { lean: FACE * 1.45, make(h) { for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283 - Math.PI / 2, n = HI ? 9 : 5; for (let k = 0; k < n; k++) { const t = k / (n - 1), r = .045 + t * .175, w = .058 * (1 - t * .68); egg(h, [Math.cos(a) * r, .03, Math.sin(a) * r], [w, w * .72, w], t > .55 ? '#ffa24a' : '#ff8430'); if (k % 2 === 0 || !HI) egg(h, [Math.cos(a) * r, .03 + w * .7, Math.sin(a) * r], [.0105, .006, .0105], '#ffe9c4'); } } egg(h, [0, .035, 0], [.075, .05, .075], '#ff7a26');
    for (const s of [-1, 1]) { egg(h, [.026 * s, .083, -.012], [.0115, .007, .0135], '#3a1d14'); egg(h, [.044 * s, .079, .012], [.011, .005, .008], '#ff5f4a'); } smile(h, .083, .012, .017); } },
  jelly: { stem: .4, make(h) { link(h, [0, -.02, 0], [0, .26, 0], .0115, '#b9e08a'); h.put(halfBall, M4(0, .19, 0, 0, 0, 0, .135, .15, .135), '#b58cff'); h.put(halfBall, M4(0, .187, 0, 0, 0, 0, .1, .1, .1), '#e3ccff'); h.ring(12, { len: .06, wid: .06, tilt: -62, bend: 30, r: .122, y: .198, shape: 'fan', seg: 3, c0: '#c9a8ff', c1: '#f6eaff', loose: .2 });
    for (let i = 0; i < 8; i++) { const a = i * .785 + .2, c = i % 2 ? '#ff9fdc' : '#d3b4ff'; let q = [Math.cos(a) * .075, .19, Math.sin(a) * .075]; for (let k = 1; k <= (HI ? 5 : 3); k++) { const n = HI ? 5 : 3, r = .075 + Math.sin(k * 2.1 + i) * .022, b = [Math.cos(a) * r, .19 - k / n * (.2 + (i % 3) * .04), Math.sin(a) * r]; link(h, q, b, .0085 * (1 - k / n * .5), c); q = b; } }
    face(h, [0, .235, .128], .042); for (const [x, y, z] of [[.06, .31, .065], [-.07, .3, .06], [0, .33, .03], [.09, .27, -.05], [-.09, .27, -.05]]) dotAt(h, [x, y, z], .0125, '#f8ecff'); } },
  wave: { stem: .42, make(h) { // one big wave curling over, with foam on its edge
    const C = ['#0b4fc0', '#1f78e6', '#4aa6fa', '#9adcff'], y = .185, end = 3.75, n = HI ? 13 : 7;
    [.142, .114, .086, .058].forEach((R, k) => h.put(new T.TorusGeometry(1, .017 / R, HI ? 8 : 5, HI ? 22 : 11, 4.95 - k * .12), M4(0, y, 0, 0, 0, -1.2 + k * .06, R, R, R * 3.6), C[k]));
    for (let i = 0; i < n; i++) { const a = .5 + i / (n - 1) * (end - .5), R = .158 + (i % 2) * .007; dotAt(h, [Math.cos(a) * R, y + Math.sin(a) * R, (i % 3 - 1) * .022], .021 + (i % 3) * .004, '#ffffff'); }
    for (const [r, a, q] of [[.142, end, .035], [.105, end + .1, .032], [.07, end + .1, .028], [.125, end + .28, .024], [.085, end + .4, .022]]) dotAt(h, [Math.cos(a) * r, y + Math.sin(a) * r, .02], q, '#ffffff');
    egg(h, [.02, .025, 0], [.18, .045, .12], C[1]); egg(h, [.09, .045, .03], [.09, .04, .08], C[0]); egg(h, [-.08, .035, .045], [.085, .035, .07], C[2]); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; dotAt(h, [.02 + Math.cos(a) * .172, .035, Math.sin(a) * .115], .019 + (i % 2) * .007, '#ffffff'); }
    for (const [x, q, r] of [[.19, .3, .013], [.225, .235, .009], [.15, .365, .01], [-.2, .3, .01]]) egg(h, [x, q, .02], [r, r * 1.4, r], '#5fc4ff'); } },
  seaflower: { thick: 2.2, make(h) { h.put(HI ? ball : ballFar, M4(0, .01, 0, 0, 0, 0, .075, .065, .075), '#d62f86'); const n = HI ? 38 : 18; for (let i = 0; i < n; i++) { const ph = Math.acos(1 - 1.02 * (i + .5) / n), a = i * GA, l = .19 + wob(i) * .02, d = [Math.sin(ph) * Math.cos(a), Math.cos(ph), Math.sin(ph) * Math.sin(a)], m = [d[0] * l * .6, .03 + d[1] * l * .62, d[2] * l * .6], b = [d[0] * l, .05 + d[1] * l * 1.02, d[2] * l], c = i % 3 ? '#ff5fae' : '#ff8cc8'; link(h, [d[0] * .04, .02, d[2] * .04], m, .0125, '#e8408f'); link(h, m, b, .0105, c); dotAt(h, b, .0185, i % 2 ? '#fff0a8' : '#ffd3ec'); } } },
  clownfish: { lean: .12, make(h) { const y = .125, O = '#ff7a1a', fin = (m, len, wid, c1 = '#ffb35a') => { for (const f of [0, 1]) h.put(petal({ len, wid, tilt: 0, bend: 0, cup: 0, shape: 'fan', c0: O, c1, rim: 0 }), m.clone().multiply(M4(0, f * .004, 0, Math.PI / 2))); };
    egg(h, [0, y, 0], [.175, .112, .075], O); for (const [x, r] of [[.075, .9], [-.045, .97], [-.135, .64]]) { h.put(HI ? torus : torusFar, M4(x, y, 0, 0, Math.PI / 2, 0, .078 * r, .113 * r, .062), '#ffffff'); for (const s of [-1, 1]) h.put(HI ? torus : torusFar, M4(x + s * .012, y, 0, 0, Math.PI / 2, 0, .0755 * r, .111 * r, .022), '#2b1a18'); } egg(h, [0, y, 0], [.1755, .1125, .0752], O);
    fin(M4(-.15, y, 0, 0, Math.PI), .12, .17); fin(M4(-.01, y + .085, 0, 0, 0, 1.9), .1, .13); fin(M4(-.02, y - .09, 0, 0, 0, -2.1), .075, .08); for (const s of [-1, 1]) { fin(M4(.02, y - .015, .068 * s, 0, 0, -2.6).multiply(M4(0, 0, 0, s * .5)), .07, .07); egg(h, [.115, y + .03, .052 * s], [.021, .024, .012], '#ffffff'); egg(h, [.12, y + .03, .061 * s], [.012, .015, .008], '#1d1420'); dotAt(h, [.124, y + .037, .068 * s], .0045, '#ffffff'); }
    egg(h, [.172, y - .018, 0], [.012, .008, .02], '#c4430a'); h.ring(7, { len: .2, wid: .035, tilt: 40, bend: 40, shape: 'thin', c0: '#127a6a', c1: '#5fe0b4', y: -.02 }); for (const [x, q, r] of [[.21, .05, .013], [.235, .09, .009], [.215, .125, .006]]) dotAt(h, [x, y + q, 0], r, '#bfeaff'); } },
  octopus: { lean: .1, stem: .46, make(h) { egg(h, [0, .19, -.005], [.112, .125, .105], '#9a5cf2'); egg(h, [0, .115, 0], [.09, .07, .085], '#9a5cf2'); for (let i = 0; i < 8; i++) { const a = i * .785 + .39, C = Math.cos(a), Z = Math.sin(a), pts = [[.06, .1], [.125, .045], [.185, .03], [.225, .065], [.215, .105]]; for (let k = 1; k < pts.length; k++) { const [r0, y0] = pts[k - 1], [r1, y1] = pts[k], w = .03 - k * .0045; link(h, [C * r0, y0, Z * r0], [C * r1, y1, Z * r1], w, k % 2 ? '#8a4be4' : '#a56bf8'); dotAt(h, [C * r1, y1, Z * r1], w * 1.02, '#a56bf8'); } if (HI) for (const [r, y] of [[.1, .085], [.15, .056]]) dotAt(h, [C * r, y, Z * r], .0095, '#ffc4ea'); }
    face(h, [0, .185, .1], .046, '#5a1fa8'); for (const [x, y, z] of [[.05, .29, .035], [-.055, .28, .04], [.0, .3, .02]]) egg(h, [x, y, z], [.016, .01, .014], '#c9a2ff'); } },
  bubble: { make(h) { const n = HI ? 17 : 12, C = ['#a9e2ff', '#7fcfff', '#d0c6ff', '#c4f3ff', '#ffd6f2']; for (let i = 0; i < n; i++) { const ph = Math.acos(1 - 1.5 * (i + .5) / n), a = i * GA, r = .036 + Math.abs(wob(i + 2)) * .034, R = .118 + (i % 3) * .016, p = [Math.sin(ph) * Math.cos(a) * R, .08 + Math.cos(ph) * R, Math.sin(ph) * Math.sin(a) * R]; dotAt(h, p, r, C[i % 5]); egg(h, [p[0] + r * .36, p[1] + r * .56, p[2] + r * .66], [r * .2, r * .2, r * .16], '#ffffff'); } h.ball(0, .07, 0, .085, '#5fbcf5', 1); for (const [x, y, z, r] of [[.13, .27, 0, .015], [-.11, .29, .03, .02], [.04, .32, -.03, .012]]) dotAt(h, [x, y, z], r, '#c4f0ff'); } },

  // ----- floor 8: sweets -----
  cookie: { lean: FACE * 1.5, make(h) { h.ring(14, { len: .1, wid: .07, tilt: 0, bend: 12, r: .13, y: -.006, shape: 'fan', c0: '#ffb35a', c1: '#fff0d0' }); egg(h, [0, .012, 0], [.165, .034, .165], '#c98240'); egg(h, [0, .02, 0], [.155, .035, .155], '#e2a35c'); for (const [r, a, s] of [[.02, 1, 1.1], [.075, .2, 1], [.08, 1.5, .85], [.07, 2.7, 1.1], [.085, 3.9, .95], [.075, 5.1, 1.05], [.128, .8, .8], [.125, 2.1, .9], [.13, 3.3, .75], [.125, 4.5, .9], [.128, 5.7, .8]]) egg(h, [Math.cos(a) * r, .052 - r * .11, Math.sin(a) * r], [.021 * s, .012, .019 * s], '#4b2615'); } },
  cherry: { leaf: 'wide', stem: .56, make(h) { const top = [0, .06, 0]; for (const [x, z, y] of [[-.085, .03, -.1], [.09, .035, -.085]]) { link(h, top, [x * .75, y + .11, z * .8], .0055, '#6a9a3f'); link(h, [x * .75, y + .11, z * .8], [x, y + .05, z], .0055, '#6a9a3f'); egg(h, [x, y, z], [.064, .06, .062], '#d9102f'); egg(h, [x, y + .052, z], [.018, .01, .018], '#9a0a20'); egg(h, [x - .022, y + .028, z + .046], [.013, .016, .008], '#ff9aa8'); }
    const f = floret(b => { b.ring(5, { len: .1, wid: .095, tilt: 14, bend: 14, shape: 'fan', notch: .1, seg: 5, c0: '#ff7fb0', c1: '#fff2f8' }); b.threads(9, .026, .035, '#ff9cc4', '#ffd34d', .0065); }); for (const [x, y, z, rx, rz, k] of [[0, .085, .03, .9, 0, 1.15], [-.07, .075, -.03, .2, .7, .85], [.07, .075, -.03, .2, -.7, .85]]) h.put(f, M4(x, y, z, rx, 0, rz, k)); } },
  strawberry: { lean: FACE * .7, make(h) { h.ring(6, { len: .22, wid: .175, tilt: 2, bend: 16, shape: 'round', c0: '#ffe08a', c1: '#ffffff', vein: .06 }); h.ring(8, { len: .1, wid: .045, tilt: 14, bend: 24, y: .012, shape: 'point', c0: '#2f8a3a', c1: '#7fd05a' }); egg(h, [0, .075, 0], [.084, .066, .084], '#e8142f'); egg(h, [0, .11, 0], [.07, .075, .07], '#ee1c35'); egg(h, [0, .15, 0], [.046, .06, .046], '#f4283f'); const n = HI ? 34 : 14; for (let i = 0; i < n; i++) { const t = (i + .5) / n, y = .055 + t * .135, r = y < .1 ? .083 : .083 - (y - .1) ** 1.15 * .72, a = i * GA; egg(h, [Math.cos(a) * r, y, Math.sin(a) * r], [.0055, .0085, .0055], '#ffe27a'); } } },
  popcorn: { lean: .15, make(h) { bucket(h, .088, .062, .16, ['#ee2f3f', '#ffffff'], 14); const n = HI ? 24 : 13; for (let i = 0; i < n; i++) { const a = i * GA, q = Math.sqrt((i + .5) / n), r = q * .098, y = .165 + (1 - q * q) * .085, k = .031 + wob(i) * .005; dotAt(h, [Math.cos(a) * r, y, Math.sin(a) * r], k, i % 3 ? '#fff8e2' : '#ffeeb8'); if (HI) for (let j = 0; j < 2; j++) dotAt(h, [Math.cos(a) * r + wob(i * 3 + j) * .024, y + .018, Math.sin(a) * r + wob(i * 5 + j) * .024], k * .55, j ? '#ffd86a' : '#fffdf4'); } for (const [x, y, z] of [[.1, .3, .02], [-.08, .33, 0], [.02, .36, -.02]]) { dotAt(h, [x, y, z], .022, '#fff8e2'); dotAt(h, [x + .015, y + .012, z], .013, '#ffe08a'); } } },
  jellybean: { lean: FACE * 1.2, make(h) { const C = ['#ff4f6f', '#ffb01f', '#ffe23d', '#4fd07a', '#3fa9ff', '#a56bff', '#ff8fd0']; const bean = (a, r, y, k, c, up = 0) => { const m = M4(0, 0, 0, 0, -a).multiply(M4(r, y, 0, 0, 0, up)); h.put(HI ? ballMid : ballFar, m.clone().multiply(M4(0, 0, 0, 0, 0, 0, .055 * k, .03 * k, .033 * k)), c); h.put(HI ? bead : beadFar, m.multiply(M4(.016 * k, .0245 * k, 0, 0, 0, 0, .013 * k, .0065 * k, .0075 * k)), '#ffffff'); }; for (let i = 0; i < 12; i++) bean(i / 12 * 6.283, .165, .006, 1.12, C[i % 7]); for (let i = 0; i < 9; i++) bean(i / 9 * 6.283 + .3, .102, .036, 1.05, C[(i + 3) % 7], .3); for (let i = 0; i < 5; i++) bean(i / 5 * 6.283, .045, .064, .95, C[(i + 5) % 7], .5); } },
  macaron: { lean: FACE * .95, make(h) { const mac = (m, c, k) => { const e = (y, a, b, col) => h.put(HI ? ball : ballFar, m.clone().multiply(M4(0, y, 0, 0, 0, 0, a * k, b * k, a * k)), col); e(.017 * k, .066, .026, c); e(-.017 * k, .066, .026, c); e(0, .063, .017, '#fff6e6'); }; const C = ['#c9a2ff', '#ff9cc8', '#a5e8c4', '#ffe08a', '#9fd4ff', '#ffb59a']; for (let i = 0; i < 6; i++) mac(M4(0, 0, 0, 0, -i / 6 * 6.283).multiply(M4(.128, .02, 0, 0, 0, -.62)), C[i], 1); mac(M4(0, .07, 0), '#b07cf5', 1.12); h.ring(12, { len: .19, wid: .06, tilt: -6, bend: 10, y: -.03, shape: 'point', c0: '#7fc46a', c1: '#c9efb0' }); } },
  donut: { lean: FACE * 1.5, make(h) { h.ring(12, { len: .1, wid: .085, tilt: -2, bend: 12, r: .13, y: -.012, shape: 'fan', c0: '#8fd8ff', c1: '#eefaff' }); egg(h, [0, -.002, 0], [.12, .012, .12], '#d9f4ff'); h.put(HI ? fatRing : fatFar, M4(0, .02, 0, 0, 0, 0, .118, .118, .118), '#dd9a50'); h.put(HI ? fatRing : fatFar, M4(0, .034, 0, 0, 0, 0, .118, .105, .118), '#ff6fae'); const C = ['#ffffff', '#ffe23d', '#5fd0ff', '#7ee08a', '#a56bff'], n = HI ? 30 : 12; for (let i = 0; i < n; i++) { const a = i * GA, r = .118 + wob(i + 4) * .026; h.put(rod, M4(Math.cos(a) * r, .083 - Math.abs(r - .118) * .35, Math.sin(a) * r, 0, i * 1.9, Math.PI / 2, .005, .024, .005), C[i % 5]); } } },
  cupcake: { lean: .22, make(h) { bucket(h, .1, .07, .11, ['#5fc4f0', '#e8f8ff'], 16); [[.092, .125, '#ff8cc0'], [.074, .163, '#ff9ccb'], [.052, .198, '#ffaed6'], [.028, .228, '#ffc2e2']].forEach(([r, y, c]) => { h.put(HI ? fatRing : fatFar, M4(0, y, 0, .08, r * 40, 0, r, r * .3 + .042, r), c); egg(h, [0, y, 0], [r, .03, r], c); }); dotAt(h, [0, .275, 0], .034, '#e8142f'); egg(h, [.01, .29, .022], [.009, .01, .006], '#ffb3bd'); link(h, [0, .3, 0], [.02, .345, 0], .004, '#6a9a3f'); const C = ['#ffe23d', '#ffffff', '#5fd0ff', '#a56bff']; for (let i = 0; i < (HI ? 20 : 8); i++) { const a = i * GA, t = i / (HI ? 20 : 8), r = .118 - t * .08; h.put(rod, M4(Math.cos(a) * r, .14 + t * .1, Math.sin(a) * r, .5, a, 1.2, .0045, .02, .0045), C[i % 4]); } } },
  icecream: { lean: .15, stem: .42, make(h) { h.put(new T.ConeGeometry(.092, .2, HI ? 18 : 9).rotateX(Math.PI), M4(0, .1, 0), '#dc9a4e'); if (HI) for (let i = 0; i < 9; i++) for (const s of [-1, 1]) { const a = i / 9 * 6.283, b = a + s * .9; link(h, [Math.cos(a) * .094, .197, Math.sin(a) * .094], [Math.cos(b) * .04, .08, Math.sin(b) * .04], .0028, '#b5712f'); } h.put(HI ? torus : torusFar, M4(0, .2, 0, Math.PI / 2, 0, 0, .084, .084, .07), '#e8b06a');
    for (const [x, y, z, r, c] of [[-.05, .235, .012, .066, '#ff9cc4'], [.05, .235, .012, .066, '#a5ecc9'], [0, .24, -.04, .064, '#8a5638'], [0, .315, .005, .064, '#fff3d2']]) { dotAt(h, [x, y, z], r, c); for (let i = 0; i < 5; i++) dotAt(h, [x + Math.cos(i * 1.257 + x * 20) * r * .8, y - r * .5, z + Math.sin(i * 1.257 + x * 20) * r * .8], r * .27, c); } dotAt(h, [0, .39, .005], .024, '#e8142f'); h.put(rod, M4(.05, .37, -.02, 0, 0, -.35, .012, .12, .012), '#c9853c'); } },
  chocolate: { make(h) { roseOf('#2a1108', '#6b3518', '#d08a4e')(h); h.ring(8, { len: .13, wid: .05, tilt: -4, bend: -12, y: -.006, shape: 'point', c0: '#e0a21b', c1: '#ffe89a' }); } },

  // ----- floor 9: space -----
  sun: { lean: FACE * 1.5, make(h) { h.ring(12, { len: .15, wid: .07, tilt: 0, bend: 0, r: .085, shape: 'point', c0: '#ff7a0a', c1: '#ffb01f', loose: 0 }); h.ring(12, { len: .115, wid: .06, tilt: 5, bend: 0, r: .085, off: .262, y: .006, shape: 'point', c0: '#ffb81f', c1: '#ffe95a', loose: 0 }); egg(h, [0, .012, 0], [.115, .055, .115], '#ffd21f'); for (const s of [-1, 1]) { egg(h, [.036 * s, .064, -.018], [.012, .007, .017], '#5a2a10'); dotAt(h, [.039 * s, .071, -.025], .0045, '#ffffff'); egg(h, [.062 * s, .057, .014], [.017, .005, .011], '#ff8a4a'); } smile(h, .066, .016, .026); } },
  cloud: { stem: .44, make(h) { ['#ff4f5f', '#ff9d2f', '#ffe23d', '#4fd07a', '#3fa9ff', '#a56bff'].forEach((c, i) => h.put(HI ? arch : archFar, M4(0, .09, 0, 0, 0, 0, .2 - i * .019, .2 - i * .019, .16), c)); for (const s of [-1, 1]) for (const [x, y, z, r] of [[.15, .085, .015, .058], [.205, .07, 0, .043], [.1, .07, .012, .045], [.16, .12, 0, .044], [.13, .05, .02, .04], [.185, .045, .012, .034]]) dotAt(h, [x * s, y, z], r, y < .06 ? '#ffe3f1' : '#ffffff'); face(h, [-.145, .083, .072], .026); face(h, [.145, .083, .072], .026); h.ring(6, { len: .13, wid: .05, tilt: 16, bend: -20, shape: 'point', c0: '#3f8a41', c1: '#8fd06a' }); } },
  thunder: { stem: .4, make(h) { const y = .27; link(h, [0, -.02, 0], [0, .24, 0], .0115, '#4a8f45'); for (const [x, dy, z, r, c] of [[0, .02, 0, .088, '#7f8bb8'], [-.09, -.01, .005, .066, '#8d99c6'], [.095, -.01, .005, .068, '#8d99c6'], [-.045, .055, -.01, .062, '#a3afd8'], [.05, .06, -.01, .064, '#a3afd8'], [-.15, -.025, 0, .044, '#7f8bb8'], [.155, -.025, 0, .044, '#7f8bb8'], [0, -.03, .02, .07, '#6f7aa8']]) dotAt(h, [x, y + dy, z], r, c); h.put(boltGeo, M4(.005, y - .06, .075, 0, 0, 0, .2), '#ffdf1f'); h.put(boltGeo, M4(-.105, y - .055, .03, 0, .2, .12, .125), '#ffc21f'); h.put(boltGeo, M4(.115, y - .055, .03, 0, -.2, -.12, .125), '#ffc21f'); for (const [x, d, z] of [[-.16, .1, .03], [-.06, .15, .05], [.07, .13, .05], [.165, .11, .03], [-.115, .19, .0], [.12, .2, 0]]) egg(h, [x, y - d, z], [.0085, .017, .0085], '#5fc4ff'); } },
  saturn: { lean: .5, make(h) { const y = .13; link(h, [0, -.02, 0], [0, .05, 0], .0115, '#4a8f45'); dotAt(h, [0, y, 0], .108, '#f0a758'); for (const [dy, r, c] of [[.05, .097, '#ffd08a'], [.018, .108, '#d9803c'], [-.03, .105, '#ffd08a'], [-.066, .087, '#d9803c']]) h.put(HI ? torus : torusFar, M4(0, y + dy, 0, Math.PI / 2, 0, 0, r * .93, r * .93, .07), c); for (const [r, c, k] of [[.158, '#ffe9bd', 1], [.187, '#e59a5a', .9], [.216, '#ffd9a0', .8]]) h.put(HI ? torus : torusFar, M4(0, y, 0, Math.PI / 2 + .12, 0, .32, r, r, .035 * k), c); for (const [x, q, z] of [[.17, .1, .05], [-.18, .08, .03], [.1, .17, 0], [-.09, -.09, .1]]) h.put(starGeo(.02, .009, .008, '#ffe23d', '#ffffff'), M4(x, y + q, z, 1.2)); } },
  earth: { lean: .3, make(h) { const y = .14, R = .135, on = (px, py, pz, a, b, c, lift = 0) => { const v = new T.Vector3(px, py, pz).normalize(); h.put(HI ? ball : ballFar, new T.Matrix4().compose(v.clone().multiplyScalar(R * .955 + lift).add(new T.Vector3(0, y, 0)), new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), v), new T.Vector3(a, .0135, b)), c); }; dotAt(h, [0, y, 0], R, '#2a86ee'); for (const q of [[-.5, .5, .75, .055, .04], [-.35, .1, .95, .035, .05], [-.2, -.45, .85, .03, .045], [.55, .45, .7, .05, .045], [.6, -.05, .8, .04, .055], [.2, .85, .4, .05, .03], [.9, .3, -.2, .06, .05], [-.9, .1, -.3, .05, .06], [0, .3, -1, .07, .05], [.3, -.5, -.8, .05, .05]]) on(...q, '#4fc45f'); for (const q of [[.1, .35, 1, .05, .016], [.35, -.35, .95, .045, .014], [-.7, .75, .3, .045, .02], [-.7, -.25, .7, .04, .013], [0, 1, 0, .035, .035], [.7, .6, -.5, .05, .02]]) on(...q, '#ffffff', .008); dotAt(h, [.185, y + .1, .04], .033, '#d9dde8'); for (const [x, q] of [[.175, .115], [.2, .09], [.186, .078]]) dotAt(h, [x, y + q, .067], .008, '#b3bacb'); h.ring(8, { len: .15, wid: .06, tilt: 8, bend: 28, shape: 'point', c0: '#5b3fd0', c1: '#b9a5ff', y: -.01 }); } },
  comet: { lean: .3, make(h) { const c = [.09, .23, .02]; link(h, [0, -.01, 0], [.075, .18, 0], .0115, '#4a8f45'); const tail = floret(b => { b.ring(11, { len: .3, wid: .075, tilt: 74, bend: 8, r: .03, shape: 'thin', cup: .5, c0: '#ffffff', c1: '#5b6bff', ao: 0, vein: 0, loose: 1.4 }); b.ring(9, { len: .38, wid: .07, tilt: 81, bend: 6, r: .018, off: .3, shape: 'thin', cup: .5, c0: '#ffffff', c1: '#2fc0ff', ao: 0, vein: 0, loose: 1.4 }); b.ring(6, { len: .44, wid: .06, tilt: 86, bend: 3, r: .008, shape: 'thin', cup: .5, c0: '#ffffff', c1: '#b45fff', ao: 0, vein: 0 }); }); h.put(tail, M4(c[0] - .02, c[1] + .016, c[2] - .02, -.25, 0, .95)); dotAt(h, c, .084, '#c4ecff'); face(h, [c[0] + .008, c[1] + .022, c[2] + .081], .032); for (const [x, y, z, r] of [[-.02, .1, .03, .02], [-.16, .2, .03, .017], [.2, .12, .02, .018], [.21, .33, 0, .021], [-.05, .4, 0, .018]]) h.put(starGeo(r, r * .45, r * .4, '#ffd21f', '#fff6b0'), M4(x, y, z, 1.4)); } },
  ufo: { lean: .3, make(h) { const y = .16; h.ring(10, { len: .17, wid: .055, tilt: -62, bend: -4, r: .05, y: y - .02, shape: 'strap', c0: '#fff6a8', c1: '#c9ffd9', loose: 0, ao: 0 }); egg(h, [0, y, 0], [.2, .045, .2], '#8f7bea'); egg(h, [0, y + .018, 0], [.165, .04, .165], '#c3b5ff'); h.put(HI ? torus : torusFar, M4(0, y, 0, Math.PI / 2, 0, 0, .185, .185, .1), '#6b52d6'); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; dotAt(h, [Math.cos(a) * .206, y + .004, Math.sin(a) * .206], .0155, ['#ffe23d', '#ff5fae', '#5fe0ff'][i % 3]); } h.put(HI ? torus : torusFar, M4(0, y + .05, 0, Math.PI / 2, 0, 0, .085, .085, .07), '#6b52d6'); egg(h, [0, y + .095, 0], [.06, .064, .057], '#7fe05a'); for (const s of [-1, 1]) { egg(h, [.024 * s, y + .1, .05], [.0155, .021, .009], '#1d1430', -s * .3); dotAt(h, [.02 * s, y + .109, .058], .0045, '#ffffff'); link(h, [.02 * s, y + .15, 0], [.04 * s, y + .195, 0], .0045, '#7fe05a'); dotAt(h, [.04 * s, y + .2, 0], .0125, '#ffe23d'); } h.put(rod, M4(0, y + .072, .055, 0, 0, Math.PI / 2, .003, .018, .003), '#1d1430'); } },
  rocket: { stem: .42, make(h) { for (const [x, z, r] of [[0, 0, .05], [.06, .02, .038], [-.06, .02, .038], [.03, -.055, .036], [-.035, -.05, .034], [0, .06, .036]]) dotAt(h, [x, 0, z], r, '#f1f3fa'); h.ring(7, { len: .12, wid: .06, tilt: -78, bend: 4, r: .012, y: .13, shape: 'drop', c0: '#fff3a0', c1: '#ff5a0a', loose: .3, ao: 0 }); egg(h, [0, .25, 0], [.074, .135, .074], '#f7f8fd'); h.put(cap, M4(0, .25, 0, 0, 0, 0, .0755, .137, .0755), '#ee2f45'); h.put(HI ? torus : torusFar, M4(0, .165, 0, Math.PI / 2, 0, 0, .055, .055, .08), '#ee2f45'); h.put(HI ? torus : torusFar, M4(0, .268, .07, 0, 0, 0, .029, .029, .035), '#8f9ab8'); egg(h, [0, .268, .068], [.027, .027, .013], '#5fc4ff'); dotAt(h, [-.009, .277, .08], .006, '#ffffff'); for (let i = 0; i < 3; i++) { const a = [0, Math.PI, Math.PI / 2][i]; for (const f of [0, 1]) h.put(petal({ len: .15, wid: .085, tilt: 0, bend: -24, cup: 0, shape: 'drop', c0: '#ee2f45', c1: '#c4142b', rim: 0 }), M4(0, 0, 0, 0, a).multiply(M4(.045, .215, 0, 0, 0, -1.05)).multiply(M4(0, 0, f * .006, Math.PI / 2))); } } },
  aurora: { lean: FACE * 1.2, make(h) { const o = { cup: .3, shape: 'point', seg: 9, loose: .4, vein: -.45, rim: .3, ao: 0 }; h.ring(6, { len: .285, wid: .13, tilt: 34, bend: -58, c0: '#123a8a', c1: '#8a5bff', ...o }); h.ring(6, { len: .25, wid: .115, tilt: 44, bend: -52, off: .52, y: .008, c0: '#0a7a8a', c1: '#3dffb0', ...o }); h.ring(6, { len: .15, wid: .065, tilt: 58, bend: -30, off: .2, y: .014, c0: '#0fb0a0', c1: '#d9ffe0', ...o }); h.ball(0, .045, 0, .024, '#e8ffd9', 1); h.threads(9, .055, .125, '#8affd0', '#ffffff', .0125); } },
  blackhole: { lean: FACE * 1.35, make(h) { h.put(swirl(.235, ['#ff7a1f', '#ffc84a', '#ff3d8b', '#7a2bd8']), M4(0, 0, 0, 0, 0, 0, 1, .22, 1)); h.put(HI ? torus : torusFar, M4(0, .03, 0, Math.PI / 2, 0, 0, .095, .095, .13), '#fff0b0'); egg(h, [0, .035, 0], [.086, .075, .086], '#0b0614'); h.ring(18, { len: .1, wid: .035, tilt: -4, bend: 8, r: .19, y: -.004, shape: 'point', c0: '#3a1478', c1: '#a56bff' }); for (let i = 0; i < 12; i++) { const a = i * GA, r = .13 + (i % 4) * .035; dotAt(h, [Math.cos(a) * r, .04, Math.sin(a) * r], .0065 + (i % 3) * .002, '#ffffff'); } } }
};

// Chocolates on a stick. stick = no green stem and no leaves.
const CHOC = { white: ['#f3dfb8', '#fff4dc', '#e9cf9f', '#8a4a26'], milk: ['#8f5230', '#b06d42', '#774024', '#fff0d8'], dark: ['#43241a', '#63382a', '#331a12', '#f0b9c8'] }; // body, light edge, groove, drizzle
const CHOC_SHAPE = {
  heart(h, [a, b, c, d]) { h.put(heart(.27, b, a, -.34), M4(0, .01, .15, 0, Math.PI / 2)); h.put(heart(.27, c, c, 0), M4(0, -.02, .15, 0, Math.PI / 2)); drizzle(h, d, .05, .078); },
  bar(h, [a, b, c]) { for (let i = 0; i < 2; i++) for (let k = 0; k < 3; k++) { const x = (i - .5) * .125, z = (k - 1) * .115; h.put(box1, M4(x, .02, z, 0, 0, 0, .122, .05, .112), a); h.put(box1, M4(x, .05, z, 0, 0, 0, .09, .016, .08), b); } h.put(box1, M4(0, .012, 0, 0, 0, 0, .25, .03, .345), c); },
  truffle(h, [a, , c, d]) { h.put(ball, M4(0, .04, 0, 0, 0, 0, .13, .12, .13), a); for (let i = 0; i < 9; i++) { const t = i * 2.39996, r = .1 * Math.sqrt((i + .5) / 9); h.put(bead, M4(Math.cos(t) * r, .04 + Math.sqrt(Math.max(0, .0144 - r * r)) + .004, Math.sin(t) * r, 0, t, 0, .012), i % 2 ? d : c); } h.ring(12, { len: .075, wid: .07, tilt: -4, bend: -30, r: .07, y: -.055, shape: 'fan', c0: '#e8638f', c1: '#ffc2d6' }); },
  flower(h, [a, b, c, d]) { h.ring(6, { len: .13, wid: .115, tilt: 10, bend: 26, r: .035, y: .015, shape: 'round', c0: c, c1: a }); h.ring(5, { len: .085, wid: .08, tilt: 30, bend: 24, r: .02, y: .035, off: .4, shape: 'round', c0: a, c1: b }); h.put(ball, M4(0, .06, 0, 0, 0, 0, .034), d); }
};
const box1 = new T.BoxGeometry(1, 1, 1), drizzle = (h, c, w, y) => { for (let i = 0; i < 5; i++) { const z = (i - 2) * .042 + .01, q = w * (1 - Math.abs(i - 1.6) * .2); link(h, [-q, y, z - .018], [q, y, z + .018], .006, c); } };
// Muffins and little cakes on a stick: a paper cup or two layers of sponge, a swirl of cream, and what belongs on top.
const BAKE = { // cup or sponge, its second colour, top, cream, topping
  'muffin.vanilla': ['#ffd9a0', '#fff1d6', '#e9b765', '#fff6e2', 'sprinkles'], 'muffin.choco': ['#8a5636', '#b98258', '#5b3222', '#7b4a31', 'chips'], 'muffin.blueberry': ['#8fa8ea', '#dbe4ff', '#e3b874', '#b9a5ee', 'blueberry'], 'muffin.strawberry': ['#ff9db8', '#ffe3ea', '#ecb98a', '#ffb6ca', 'strawberry'],
  'cake.strawberry': ['#f7d9a8', '#ff8fae', '#ffc4d3', '#ffffff', 'strawberry'], 'cake.choco': ['#6b3d28', '#f3dfc4', '#4a281b', '#8d5a3c', 'chips'], 'cake.lemon': ['#ffe9a3', '#fff8dc', '#ffd84a', '#fffbe6', 'lemon'], 'cake.rainbow': ['#ff7d8f', '#ffd25a', '#8fd8ff', '#ffffff', 'sprinkles'],
  'pastry.croissant': ['#f0b458', '#ffd98a', '#c8772c'], 'pastry.cinnamon': ['#f2c684', '#8c4a22', '#fffaf0'], 'pastry.donut': ['#e9a55c', '#d62a4f', '#fff8ee'], 'pastry.cookie': ['#efc07e', '#c98a44', '#4b2616']
};
const swirl3 = (h, y, r, c) => { for (const [k, q] of [[0, 1], [.032, .72], [.06, .42]]) h.put(HI ? fatRing : fatFar, M4(0, y + k, 0, 0, k * 30, 0, r * q * .62, r * .36, r * q * .62), c); dotAt(h, [0, y + .085, 0], r * .2, c); };
const topping = (h, k, y, r) => {
  if (k === 'strawberry') { egg(h, [0, y + .1, 0], [.036, .046, .036], '#ee2f4b'); h.ring(5, { len: .035, wid: .018, tilt: 20, bend: 20, y: y + .135, shape: 'point', c0: '#3f9a45', c1: '#6cc05a' }); }
  if (k === 'blueberry') for (const [x, z] of [[0, 0], [.045, .02], [-.035, .035], [-.01, -.045]]) dotAt(h, [x, y + (x || z ? .055 : .1), z], .025, '#3f4fb5');
  if (k === 'lemon') h.put(new T.CylinderGeometry(.055, .055, .014, HI ? 16 : 8), M4(0, y + .115, 0, 1.2), '#ffe23d');
  const n = HI ? 16 : 7, C = k === 'chips' ? ['#3b1f15', '#f3dfc4'] : ['#ff5d8f', '#ffe23d', '#5fd0ff', '#8fe07a', '#a56bff']; if (k === 'chips' || k === 'sprinkles') for (let i = 0; i < n; i++) { const a = i * GA, t = i / n, q = r * (.72 - t * .5); h.put(box1, M4(Math.cos(a) * q, y + .02 + t * .075, Math.sin(a) * q, a, a * 2, 0, .022, .009, .009), C[i % C.length]); }
};
// The pastries: a croissant, a cinnamon roll, a jam donut and a cookie. Each is a few smooth surfaces and small balls.
// surf: a smooth surface over a grid. fn(u, v) is the point and cf(u, v) its colour; u goes round, v along the shape.
const surf = (nu, nv, fn, cf) => { const P = [], C = [], I = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { P.push(...fn(i / nu, j / nv)); const c = cf(i / nu, j / nv); C.push(c.r, c.g, c.b); if (i && j) { const o = j * (nu + 1) + i; I.push(o - nu - 2, o - nu - 1, o - 1, o - nu - 1, o, o - 1); } } const g = solidGeo(P, C, I); g.computeVertexNormals(); return g; };
// tubeOf: a tube along path(v), v from 0 to 1, as thick as rad(v) and flat times as high as it is wide.
const tubeOf = (nu, nv, path, rad, flat, cf) => surf(nu, nv, (u, v) => {
  const p = path(v), q = path(Math.min(1, v + .01)), r = path(Math.max(0, v - .01)), t = new T.Vector3(q[0] - r[0], q[1] - r[1], q[2] - r[2]).normalize(), s = new T.Vector3().crossVectors(t, new T.Vector3(0, 1, 0)).normalize(), up = new T.Vector3().crossVectors(s, t);
  const a = u * Math.PI * 2, k = rad(v), x = Math.cos(a) * k, y = Math.sin(a) * k * flat;
  return [p[0] + s.x * x + up.x * y, p[1] + s.y * x + up.y * y, p[2] + s.z * x + up.z * y];
}, cf);
const mixc = (a, b, t) => new T.Color().lerpColors(col(a), col(b), t);
const PASTRY = {
  // Seven pieces along an arch, the middle one the lightest and the ends the darkest, with darker ridges between them.
  croissant(h, [a, b, c]) {
    const R = .14, cy = -.06;
    for (let i = 0; i < 7; i++) { const t = (i - 3) / 3, ph = t * .95, k = 1 - .55 * Math.abs(t) ** 1.6; egg(h, [R * Math.sin(ph), cy + R * Math.cos(ph), 0], [.055 * k + .012, .045 * k + .01, .045 * k + .012], Math.abs(t) > .6 ? c : Math.abs(t) > .3 ? a : b, -ph); }
    for (let i = 0; i < 6; i++) { const ph = ((i - 2.5) / 3) * .95, q = (r, z) => [r * Math.sin(ph), cy + r * Math.cos(ph), z]; link(h, q(R - .022, .03), q(R + .024, .03), .0045, c); } // a thin dark ridge where two pieces meet
  },
  // A soft dough dome, a cinnamon swirl on top, white icing round the edge and dripping down.
  cinnamon(h, [a, b, c]) {
    const top = r => .06 + .06 * Math.sqrt(Math.max(0, 1 - (r / .12) ** 2));
    egg(h, [0, .06, 0], [.12, .06, .12], a);
    // one continuous spiral ribbon of 2.5 turns, lying just above the dough
    h.put(tubeOf(HI ? 6 : 4, HI ? 60 : 30, v => { const th = v * 2.5 * 6.2832, r = .03 + .08 * v; return [r * Math.cos(th), top(r) + .009, r * Math.sin(th)]; }, v => .0105 * (1 - .15 * v), .7, () => col(b)), M4(0, 0, 0));
    // the icing rim, round the edge
    h.put(tubeOf(HI ? 6 : 3, HI ? 36 : 16, v => { const th = v * 6.2832; return [.115 * Math.cos(th), top(.115) + .001, .115 * Math.sin(th)]; }, () => .012, .45, () => col(c)), M4(0, 0, 0));
    const drips = HI ? 6 : 3; for (let k = 0; k < drips; k++) { const th = k * 6.2832 / drips + .4; egg(h, [.116 * Math.cos(th), .05, .116 * Math.sin(th)], [.014, .038, .014], c); }
  },
  // A plump round one with no hole, sugar on it and a red jam spot on top.
  donut(h, [a, b, c]) {
    h.put(surf(HI ? 24 : 12, HI ? 12 : 6, (u, v) => { const p = v * Math.PI, th = u * 6.2832; return [.125 * Math.sin(p) * Math.cos(th), .07 + .07 * Math.cos(p), .125 * Math.sin(p) * Math.sin(th)]; }, () => col(a)), M4(0, 0, 0));
    const n = HI ? 20 : 8; for (let i = 0; i < n; i++) { const f = (i + .5) / n, ph = .45 + f, al = i * 2.39996, sp = Math.sin(ph), cp = Math.cos(ph); dotAt(h, [.125 * sp * Math.cos(al), .07 + .07 * cp, .125 * sp * Math.sin(al)], .0058, c); }
    egg(h, [0, .134, 0], [.052, .016, .052], b); dotAt(h, [-.016, .146, .016], .011, '#ffb3c4');
  },
  // Round, with an uneven edge, chocolate chips on top and a few cracks.
  cookie(h, [a, b, c]) {
    const rr = t => .125 * (1 + .05 * Math.sin(3 * t + .7) + .035 * Math.sin(5 * t + 1.3) + .02 * Math.cos(7 * t));
    // one pass over the top (s from 0 to 1), the rim (1 to 2) and the underside (2 to 3)
    const at = (u, s) => { const t = u * 6.2832, rho = s < 1 ? s : s < 2 ? 1 : 3 - s, y = s < 1 ? .05 - .016 * s * s : s < 2 ? .034 - (s - 1) * .028 : .006 * rho, q = rho * rr(t); return [q * Math.cos(t), y, q * Math.sin(t)]; };
    h.put(surf(HI ? 28 : 10, HI ? 12 : 6, (u, v) => at(u, v * 3), (u, v) => { const s = v * 3; return s < 1 ? mixc(a, b, s * s * .9) : s < 2 ? mixc(b, c, .3) : mixc(b, a, .5); }), M4(0, 0, 0));
    const n = HI ? 9 : 5; for (let i = 0; i < n; i++) { const rho = .3 + .5 * ((i * .618) % 1), t = i * 2.39996 + .5, q = rho * rr(t); egg(h, [q * Math.cos(t), .05 - .016 * rho * rho - .002, q * Math.sin(t)], [.016, .008, .013], c, i); }
    for (const t of [1.9, 4.2]) { const p = r => [r * rr(t) * Math.cos(t), .05 - .016 * r * r + .002, r * rr(t) * Math.sin(t)]; link(h, p(.35), p(.78), .0028, c); }
  }
};
const BAKE_SHAPE = {
  pastry(h, cols, id) { PASTRY[id.split('.')[1]](h, cols); },
  muffin(h, [a, b, c, d, top]) { bucket(h, .098, .07, .1, [a, b], 16); egg(h, [0, .1, 0], [.112, .05, .112], c); swirl3(h, .13, .115, d); topping(h, top, .14, .115); },
  cake(h, [a, b, c, d, top], id) { const q = (y, hh, r, k) => h.put(new T.CylinderGeometry(r, r, hh, HI ? 22 : 11), M4(0, y + hh / 2, 0), k); q(0, .045, .125, a); q(.045, .016, .128, b); q(.061, .045, .125, id === 'cake.rainbow' ? '#9fe08a' : a); q(.106, .02, .13, c); for (let i = 0; i < 8; i++) { const t = i * .785; egg(h, [Math.cos(t) * .122, .1 - (i % 2) * .012, Math.sin(t) * .122], [.02, .026 + (i % 3) * .006, .016], c); if (i % 2) dotAt(h, [Math.cos(t) * .095, .14, Math.sin(t) * .095], .019, d); } swirl3(h, .13, .07, d); topping(h, top, .125, .09); }
};
const recipe = id => { const t = TREATS[id]?.treat; if (t && BAKE[id]) return RECIPES[id] ||= { lean: .42, stem: .46, stick: true, make(h) { BAKE_SHAPE[t[0]](h, BAKE[id], id); } }; if (t) return RECIPES[id] ||= { lean: FACE * 1.5, stem: .5, stick: true, make(h) { CHOC_SHAPE[t[2]](h, CHOC[t[1]]); } }; return RECIPES[mixParts(id)?.[0] || id]; };
// A mixed flower keeps the light and dark places of its own shape and takes the colours of the other one: its darkest petal
// colour becomes the other's darkest, and so on. Green parts stay green.
const green = (c, i) => c[i + 1] > c[i] * 1.15 && c[i + 1] > c[i + 2] * 1.25, light = (c, i) => c[i] * .3 + c[i + 1] * .59 + c[i + 2] * .11;
const byLight = (c, n) => { let l = Array.from({ length: n }, (_, i) => i * 3); const petals = l.filter(i => !green(c, i)); if (petals.length > n * .15) l = petals; return l.sort((a, b) => light(c, a) - light(c, b)); };
function recolour(g, n, from) {
  const c = g.attributes.color.array, mine = byLight(c, n), o = from.attributes.color.array, theirs = byLight(o, from.userData.head), new3 = new Float32Array(mine.length * 3), K = theirs.length;
  mine.forEach((_, k) => { const q = theirs[Math.min(K - 1, Math.floor((k + .5) / mine.length * K))]; for (let j = 0; j < 3; j++) new3[k * 3 + j] = o[q + j]; });
  mine.forEach((i, k) => { for (let j = 0; j < 3; j++) c[i + j] = new3[k * 3 + j]; });
}

function buildFlower(id) {
  const r = recipe(id), stem = r.stem || STEM, th = (r.thick || 1) * .0115;
  const h = new Head(M4(0, stem, 0, r.lean || 0)); r.make(h); const head = h.p.length / 3;
  // a gently bent stem
  const curve = [[0, 0, 0], [.012, stem * .35, .006], [-.004, stem * .7, .008], [0, stem + .006, 0]], n = HI ? 4 : 1;
  const pt = t => { const i = Math.min(2, Math.floor(t * 3)), f = t * 3 - i; return new T.Vector3().fromArray(curve[i]).lerp(new T.Vector3().fromArray(curve[i + 1]), f); };
  const seg = new T.CylinderGeometry(1, 1.06, 1, HI ? 8 : 4, 1, true);
  for (let i = 0; i < n; i++) { const a = pt(i / n), b = pt((i + 1) / n), d = b.clone().sub(a), l = d.length(); h.add(seg, new T.Matrix4().compose(a.add(b).multiplyScalar(.5), new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()), new T.Vector3(th, l * 1.03, th)), r.stick ? '#f6ead2' : '#4a8f45', .85 + i * .06); }
  const cut = { v: h.p.length / 3, i: h.i.length }; // bouquets use the flower without its leaves
  const L = { long: { len: stem * .85, wid: .055, tilt: 78, bend: -38, cup: .9, shape: 'thin' }, wide: { len: .23, wid: .13, tilt: 50, bend: -62, cup: .4, shape: 'point' } }[r.leaf] || { len: .21, wid: .085, tilt: 52, bend: -50, cup: .5, shape: 'point' };
  if (!r.stick) {
  const leaf = petal({ ...L, c0: '#2f7438', c1: '#74bf58', vein: -.22, rim: .06 });
  if (r.leaf === 'long') for (const a of [.6, 2.9, 4.9]) h.add(leaf, M4(0, .01, 0, 0, a, 0, 1 + Math.sin(a) * .12));
  else [[.2, .6, 1], [.36, 3.4, .9], [.55, 5.2, .7]].forEach(([y, a, s]) => h.add(leaf, M4(0, stem * y, 0, 0, a, 0, s)));
  }
  const g = h.build(); g.userData.cut = cut; g.userData.head = head; const m = mixParts(id); if (m) recolour(g, head, GEO[m[1]]); return g;
}
const buildAll = hi => { HI = hi; const o = Object.fromEntries(FLOWERS.map(x => [x.id, buildFlower(x.id)])); HI = true; return new Proxy(o, { get: (o, id) => o[id] || (typeof id === 'string' && (mixParts(id) || TREATS[id]) ? (HI = hi, o[id] = buildFlower(id), HI = true, o[id]) : undefined) }); }; // mixed flowers are made when they're needed
export const GEO = buildAll(true), GEO_FAR = buildAll(false);

const smooth = {}; // made the first time a flower is looked at in the 360° view
const smoothFlower = id => { if (!smooth[id]) { ULTRA = true; smooth[id] = buildFlower(id); ULTRA = false; } return smooth[id]; };

// In your hand it's right in front of you, so the smooth one, unless that's a very heavy one.
const handFlower = id => { const g = smoothFlower(id); return g.userData.cut.i / 3 > 15000 ? GEO[id] : g; };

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
// A paper cone with soft folds and a wavy top edge. The pattern is drawn cell by cell so it stays crisp, while the shape itself is smooth.
function wrapCone(p, bottom, top, y0, y1, wave, plain, fine) {
  const k = fine ? 2 : 1, nu = 48 * k, nv = plain ? 3 * k : p.style ? 14 : 4 * k, P = [], N = [], C = [], c = new T.Color(), a3 = new T.Vector3(), b3 = new T.Vector3();
  const at = (u, v) => { const a = u / nu * Math.PI * 2, w = Math.cos(a * 8), r = mix(bottom, top, v ** 1.15) * (1 + w * wave * v + Math.cos(a * 16) * .045 * (1 - v) ** 2); return [Math.cos(a) * r, mix(y0, y1, v) + w * wave * .5 * v * v, Math.sin(a) * r]; };
  const grid = Array.from({ length: nu + 1 }, (_, u) => Array.from({ length: nv + 1 }, (_, j) => {
    const v = j / nv, d = (x, y, o) => { const m = at(...x), n = at(...y); return o.set(m[0] - n[0], m[1] - n[1], m[2] - n[2]); };
    d([u + .2, v], [u - .2, v], a3); d([u, Math.min(1, v + .02)], [u, Math.max(0, v - .02)], b3); b3.cross(a3).normalize(); if (y1 < y0) b3.negate(); return [at(u, v), [b3.x, b3.y, b3.z], .92 + .08 * Math.cos(u / nu * Math.PI * 16)];
  }));
  for (let u = 0; u < nu; u++) for (let j = 0; j < nv; j++) {
    const q = plain ? plain : paperColor(p, Math.floor(u / k), j / nv, 48); if (Array.isArray(q)) c.copy(col(q[0])).lerp(col(q[1]), q[2]); else c.copy(col(q));
    for (const [x, y] of [[0, 0], [1, 1], [1, 0], [0, 0], [0, 1], [1, 1]]) { const [pos, nor, f] = grid[u + x][j + y], s = f * (.84 + .16 * (j + y) / nv); P.push(...pos); N.push(...nor); C.push(c.r * s, c.g * s, c.b * s); }
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(N), 3)); g.setAttribute('color', new T.BufferAttribute(new Float32Array(C), 3)); return g;
}
// A strip of ribbon along a path in the x-y plane, facing z. wide(t) is its width; notch cuts a V in the end.
function ribbon(path, wide, color, notch) {
  const n = path.length - 1, P = [], C = [], I = [], c = col(color);
  path.forEach(([x, y, z], i) => {
    const a = path[Math.max(0, i - 1)], b = path[Math.min(n, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, w = wide(i / n) / 2, s = .86 + .14 * Math.sin(i / n * Math.PI);
    for (const k of [-1, 0, 1]) { const back = i === n && notch && !k ? notch : 0; P.push(x - (b[1] - a[1]) / l * w * k - (b[0] - a[0]) / l * back, y + (b[0] - a[0]) / l * w * k - (b[1] - a[1]) / l * back, z - (k ? 0 : w * .12)); C.push(c.r * s, c.g * s, c.b * s); }
    if (i) for (const k of [0, 1]) { const o = i * 3 + k; I.push(o - 3, o, o - 2, o - 2, o, o + 1); }
  });
  const g = solidGeo(P, C, I); g.computeVertexNormals(); return g;
}
// The ribbon around the paper: a soft band that widens with it. Only its outside is drawn, so nothing shows through from below.
function ribbonBand(r, slope) {
  const P = [], C = [], I = [], n = 40; for (let i = 0; i <= n; i++) for (let j = 0; j < 5; j++) { const a = i / n * Math.PI * 2, y = .008 + j * .009, q = r + Math.max(0, y - .02) * slope * 1.25 + Math.max(0, .02 - y) * .9 + (j % 4 ? .005 : 0); P.push(Math.cos(a) * q, y, Math.sin(a) * q); C.push(1, 1, 1); if (i && j) { const o = i * 5 + j; I.push(o, o - 5, o - 1, o - 5, o - 6, o - 1); } }
  const g = solidGeo(P, C, I); g.computeVertexNormals(); return g;
}
const bowCache = {};
// A tied bow: two open loops, two tails with a notch, and a knot. About .26 wide, facing +z.
function bow(color) {
  if (bowCache[color]) return bowCache[color];
  const W = new Mesher(), steps = 16;
  for (const s of [-1, 1]) {
    // out along the front, round the end and home along the back
    W.add(ribbon(Array.from({ length: steps + 1 }, (_, i) => { const t = i / steps, x = Math.sin(t * Math.PI) ** .8; return [s * x * .135, x * .03 + Math.sin(t * Math.PI * 2) * .012, .012 + Math.sin(t * Math.PI * 2) * .034]; }), t => .024 + .05 * Math.sin(t * Math.PI) ** .7, color));
    W.add(ribbon(Array.from({ length: 9 }, (_, i) => { const t = i / 8; return [s * (.008 + t * .058 + t * t * .012), -t * .17, .008 + Math.sin(t * 4) * .012]; }), t => .02 + .024 * Math.min(1, t * 2), color, .02));
  }
  W.add(ball, M4(0, .002, .014, 0, 0, 0, .021, .025, .018), color); return bowCache[color] = W.build();
}

// How wide each flower's head is, so bouquets can give it enough room.
const sizeOf = {};
function headSize(id) {
  if (sizeOf[id]) return sizeOf[id];
  const P = GEO_FAR[id].attributes.position, n = GEO_FAR[id].userData.cut.v, from = (recipe(id).stem || STEM) * .8; let x0 = 0, x1 = 0, z0 = 0, z1 = 0;
  for (let i = 0; i < n; i++) if (P.getY(i) > from) { const x = P.getX(i), z = P.getZ(i); x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
  return sizeOf[id] = Math.min(.19, Math.max(.05, (x1 - x0 + z1 - z0) / 4));
}
// Where each flower goes: x, z = how far it leans out in each direction (in radians). Flowers you placed yourself stay put,
// the others push each other apart until everyone has room.
function arrange(items, reach) {
  const n = items.length, r = items.map(x => Math.atan(headSize(x.id) * .82 / reach)), max = Math.min(.92, Math.max(.24, Math.sqrt(r.reduce((s, x) => s + x * x, 0)) * .93 - (n > 1 ? .07 : 0)));
  const at = items.map((x, i) => { if (x.at) return { x: x.at[0] * max, z: x.at[1] * max, own: true }; const q = Math.sqrt((i + .3) / n) * max, a = i * GA; return { x: -Math.sin(a) * q, z: Math.cos(a) * q }; });
  if (!at.every(a => a.own)) for (let step = 0; step < 40; step++) {
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const a = at[i], b = at[j]; if (a.own && b.own) continue; const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz) || .001, o = (r[i] + r[j] - d) * (a.own || b.own ? .6 : .3); if (o > 0) { const kx = dx / d * o, kz = dz / d * o; if (!a.own) { a.x -= kx; a.z -= kz; } if (!b.own) { b.x += kx; b.z += kz; } } }
    for (const a of at) if (!a.own) { a.x *= .975; a.z *= .975; const q = Math.hypot(a.x, a.z); if (q > max) { a.x *= max / q; a.z *= max / q; } }
  }
  return { at, r, max };
}
// The plan of a wrapped bouquet: where everything goes, before anything is drawn.
export function planBouquet(items) { const n = items.length, reach = STEM + Math.max(0, Math.sqrt(n) - 2) * .075; return { items, n, reach, ...arrange(items, reach) }; }
const tiltAxis = a => { const q = Math.hypot(a.x, a.z); return new T.Vector3(q ? a.z / q : 1, 0, q ? -a.x / q : 0); };
const liftOf = (P, i) => { const q = Math.hypot(P.at[i].x, P.at[i].z); return P.reach - (recipe(P.items[i].id).stem || STEM) + (1 - q / P.max) * Math.min(.06, P.n * .006) + wob(i) * .012; };
export function flowerPose(P, i, raise = 0, size = 1) {
  const a = P.at[i], q = Math.hypot(a.x, a.z); // it always looks outward
  return new T.Matrix4().makeRotationAxis(tiltAxis(a), q).multiply(M4(0, liftOf(P, i) + raise, 0, 0, q > .001 ? Math.atan2(a.x, a.z) + wob(i) * .25 : 0, 0, size));
}
// One flower without its leaves, as detailed as the 360° view shows it.
const alone = {};
export function bouquetFlower(id, n) { const key = id + (n <= 15); return alone[key] ||= merge([{ geo: n <= 15 ? smoothFlower(id) : GEO[id], m: new T.Matrix4() }]); }
let sprig = null;
// A bouquet as one mesh. Its handle is at the origin, flowers point up and look outward, so it's nice from every side. More flowers make it wider and taller.
// fine = every flower in full detail, for looking at it up close. Otherwise only the dozen flowers on the front get that.
// 'far' = every flower simple, for bouquets across the room.
export function bouquetGeo(items, paperId, wrapped = true, fine = false) {
  const far = fine === 'far'; if (far) fine = false;
  const n = items.length;
  if (!wrapped) { const spread = Math.min(.82, .16 + Math.sqrt(n) * .125); return merge(items.map((x, i) => { const q = Math.sqrt((i + .3) / Math.max(1, n)) * spread, a = i * GA; return { geo: handFlower(x.id), m: new T.Matrix4().makeRotationAxis(new T.Vector3(Math.cos(a), 0, Math.sin(a)), q).multiply(M4(0, .02 - q * .05, 0, 0, a * .3)) }; })); }
  const P = planBouquet(items), front = new Set(P.at.map((a, i) => [i, a.z]).sort((a, b) => b[1] - a[1]).slice(0, 13).map(x => x[0]));
  const g = merge(items.map((x, i) => ({ geo: fine && n <= 15 ? smoothFlower(x.id) : (fine || !far && front.has(i) ? GEO : GEO_FAR)[x.id], m: flowerPose(P, i) }))), rest = bouquetRest(P, paperId, fine);
  shadeInside(g, P.reach); const whole = merge([{ geo: g, m: ID4 }, { geo: rest, m: ID4 }]); g.dispose(); rest.dispose(); return whole;
}
// How each flower lies on a flat top at y = 0: rolled to the side where it lies lowest with its face up, then tipped until the end of
// the stem and the lowest petal both touch. Its stem starts at z = 0 and the bloom points to +z. Worked out once for every flower.
const lying = {};
function lie(id) {
  if (lying[id]) return lying[id];
  const P = GEO_FAR[id].attributes.position.array, n = GEO_FAR[id].userData.cut.v * 3; let best = null;
  for (let k = 0; k < 16; k++) {
    const roll = k / 16 * Math.PI * 2, c = Math.cos(roll), s = Math.sin(roll), th = recipe(id).thick ? .0125 * recipe(id).thick : .0125; let tip = 0;
    for (let i = 0; i < n; i += 3) { const down = P[i + 2] * c - P[i] * s - th, along = P[i + 1]; if (along > .02) tip = Math.max(tip, Math.atan2(down, along)); }
    const score = tip + .12 * (1 + c); if (!best || score < best.score) best = { score, roll, tip, th };
  }
  const m = new T.Matrix4().makeRotationX(Math.PI / 2 - best.tip).multiply(new T.Matrix4().makeRotationY(best.roll)), v = new T.Vector3(), lo = new T.Vector3(9, 9, 9), hi = new T.Vector3(-9, -9, -9);
  for (let i = 0; i < n; i += 3) { v.set(P[i], P[i + 1], P[i + 2]).applyMatrix4(m); lo.min(v); hi.max(v); }
  return lying[id] = { m, lo, hi };
}
// Loose flowers side by side in rows, without touching each other or going through the table. rows = [{ x0, x1, z0, z1, y }].
// Shows as many as fit, every kind first.
export function lyingFlowers(items, rows) {
  const seen = new Set(), first = [], more = []; for (const x of items) (seen.has(x.id) ? more : first).push(x), seen.add(x.id);
  const parts = [], at = rows.map(r => r.x0);
  for (const { id } of [...first, ...more]) {
    const { m, lo, hi } = lie(id), i = rows.findIndex((r, k) => at[k] + (hi.x - lo.x) * Math.min(.95, (r.z1 - r.z0) / (hi.z - lo.z)) <= r.x1); if (i < 0) continue;
    const r = rows[i], k = Math.min(.95, (r.z1 - r.z0) / (hi.z - lo.z)); parts.push({ geo: GEO_FAR[id], m: new T.Matrix4().makeTranslation(at[i] - lo.x * k, r.y - lo.y * k + .002, r.z1 - hi.z * k).multiply(new T.Matrix4().makeScale(k, k, k)).multiply(m) }); at[i] += (hi.x - lo.x) * k + .015;
  }
  return merge(parts);
}
function shadeInside(g, reach) { // deep inside the bouquet it gets darker
  const C = g.attributes.color.array, P = g.attributes.position.array;
  for (let i = 0; i < C.length; i += 3) { const t = Math.min(1, Math.max(0, (Math.hypot(P[i], P[i + 1], P[i + 2]) / reach - .62) / .3)), k = .55 + .45 * t; C[i] *= k; C[i + 1] *= k; C[i + 2] *= k; }
}
// Everything but the flowers: stems, leaves, paper and ribbon.
export function bouquetRest(plan, paperId, fine) {
  const { n, at, max, reach } = plan, parts = [], up = new T.Vector3(0, 1, 0), W = new Mesher(), p = PAPERS.find(x => x.id === paperId) || PAPERS[0];
  const y1 = (reach - .075) * Math.cos(max), h = y1 / 1.1, top = Math.tan(max) * h + .045, tie = .04 + top * .1;
  at.forEach((a, i) => {
    const b = up.clone().applyAxisAngle(tiltAxis(a), Math.hypot(a.x, a.z)).multiplyScalar(liftOf(plan, i) + .08), f = i * GA, e = tie * .75 * Math.sqrt((i + .5) / Math.max(n, 1)), c = [Math.cos(f) * e * .8, .03, Math.sin(f) * e * .8];
    link(W, [b.x, b.y, b.z], c, .0105, '#4a8f45'); if (i < 16) link(W, c, [Math.cos(f) * e * 1.5, -.125 - .02 * wob(i + 5), Math.sin(f) * e * 1.5], .0105, '#5a9c4e');
  });
  // leaves peeking out between the flowers and the paper
  sprig ||= petal({ len: .2, wid: .075, tilt: 74, bend: -34, cup: .5, shape: 'point', c0: '#2f7438', c1: '#7cc45f', vein: -.22, rim: .06 });
  const leaves = Math.round(5 + max * 9); for (let i = 0; i < leaves; i++) { const a = i / leaves * Math.PI * 2 + wob(i) * .2, r = Math.tan(max) * (y1 - .1); parts.push({ geo: sprig, m: M4(Math.cos(a) * r, y1 - .1, -Math.sin(a) * r, 0, a, -max * .75, .9 + .2 * wob(i + 9)) }); }
  for (let i = 0; n > 4 && i < n; i++) { const a = i * GA + 1.1, q = Math.sqrt((i + .8) / n) * max * .8; parts.push({ geo: sprig, m: new T.Matrix4().makeRotationAxis(new T.Vector3(Math.cos(a), 0, Math.sin(a)), q).multiply(M4(0, reach - .2, 0, 0, a * 2, 0, .95)) }); } // and some filling the gaps in the middle
  W.add(wrapCone(p, tie * .8, top * 1.02, .03, y1, .05, '#fffdfa', fine)); W.add(wrapCone(p, tie, top, .02, h, .035, null, fine)); W.add(wrapCone(p, tie, tie * 1.75, .02, -.09, .07, null, fine)); // the last one is the gathered end below the ribbon
  const band = tie * 1.07 + .004; W.add(ribbonBand(band, Math.max(0, top - tie) / h), M4(0, 0, 0), p.ribbon); W.add(bow(p.ribbon), M4(0, .034, band + .012, 0, 0, 0, .72 + top * .8));
  const g = merge(parts); shadeInside(g, reach); const all = merge([{ geo: g, m: ID4 }, { geo: W.build(), m: ID4 }]); g.dispose(); return all;
}
// A new random order: the flowers swap places, and each gets the room it needs. Gives spots like the ones in a save.
export function shuffleSpots(items, rnd = Math.random) {
  const order = items.map((_, i) => i); for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  const P = planBouquet(order.map(i => ({ id: items[i].id }))), spots = []; order.forEach((i, k) => { spots[i] = [P.at[k].x / P.max, P.at[k].z / P.max]; }); return spots;
}
const ID4 = new T.Matrix4();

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
    const r = recipe(x.id), y = (r.stem || STEM) + (r.spike ? .13 : .04), d = r.spike ? 1.1 : 1;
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
  const start = () => {
    if (!renderer) {
      renderer = new T.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }); renderer.setSize(size, size, false);
      scene = new T.Scene(); cam = new T.PerspectiveCamera(27, 1, .1, 20);
      scene.add(new T.HemisphereLight('#ffffff', '#c9b5d4', 2.3)); const sun = new T.DirectionalLight('#fff3df', 2.2); sun.position.set(1.5, 2, 1.5); scene.add(sun);
      const mat = flowerMat.clone(); mat.onBeforeCompile = flowerMat.onBeforeCompile; mesh = new T.Mesh(GEO.rose, mat); scene.add(mesh);
      renderer.domElement.addEventListener('webglcontextrestored', () => { last = ''; });
    }
  };
  const shoot = (items, paperId) => {
    start();
    const key = paperId + items.map(x => x.id + (x.at || '')).join();
    if (key !== last) {
      last = key; if (mesh.geometry !== GEO.rose) mesh.geometry.dispose(); const geo = mesh.geometry = bouquetGeo(items, paperId); geo.computeBoundingBox();
      const { min, max } = geo.boundingBox, y = (min.y + max.y) / 2, half = Math.max(max.y - min.y, max.x - min.x, max.z - min.z) / 2, d = half * 1.02 / Math.tan(27 * Math.PI / 360) + max.z * .6;
      cam.position.set(0, y + d * .2, d); cam.lookAt(0, y, 0); mesh.rotation.y = 0; draw();
    }
    // A new canvas each time: Safari shows one blank when it's put on the page a second time. Emptying the old one frees its memory.
    if (photo) photo.width = 0; photo = document.createElement('canvas'); photo.width = photo.height = size; copy();
    return photo;
  };
  // A small picture of one flower, for mixed ones, which makeIcons doesn't know.
  shoot.flower = id => {
    start(); const was = mesh.geometry, r = recipe(id), y = (r.stem || STEM) + (r.spike ? .13 : .04), d = r.spike ? 1.1 : 1, c = document.createElement('canvas'); c.width = c.height = 128;
    mesh.geometry = GEO[id].clone(); mesh.rotation.y = 0; cam.position.set(0, y + d * .6, d); cam.lookAt(0, y, 0); draw(); c.getContext('2d').drawImage(renderer.domElement, 0, 0, 128, 128);
    mesh.geometry.dispose(); mesh.geometry = was; last = ''; return c.toDataURL();
  };
  shoot.turn = by => { if (photo) { mesh.rotation.y += by; draw(); copy(); } }; // spins the bouquet in the picture on screen
  return shoot;
}
