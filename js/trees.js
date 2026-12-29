// Leafy trees and bushes: soft clumps covered in hundreds of little leaves.
import * as T from '../vendor/three.js';
import { Mesher, col } from './mesher.js';

// [shade, middle, sunlit]
const PALETTES = {
  green: ['#23622f', '#43963f', '#8ccb52'],
  fresh: ['#2f7434', '#5cab42', '#b3dc5c'],
  pink: ['#c04f86', '#f58fb8', '#ffd9e8']
};
const rnd = i => { const s = Math.sin(i * 78.233 + 1.7) * 43758.5; return s - Math.floor(s); };
const c = new T.Color();

// Leaves over one round clump. Each leaf is lit like the clump, not like a flat card, which keeps the tree soft.
function clump(out, cx, cy, cz, r, leaves, size, pal, y0, y1, seed, core3 = [8, 6], { core: inner = .88, shade = -.14, vary = .34 } = {}) { // inner = how big the ball inside the leaves is, shade = how dark, vary = how different the leaves are
  const [dark, mid, lite] = PALETTES[pal].map(col);
  const paint = (y, k) => { const t = Math.max(0, Math.min(1, (y - y0) / (y1 - y0))) * .8 + k; if (t < .5) c.copy(dark).lerp(mid, Math.max(0, t * 2)); else c.copy(mid).lerp(lite, Math.min(1, t * 2 - 1)); out.c.push(c.r, c.g, c.b); };
  const core = new T.SphereGeometry(r * inner, ...core3), P = core.attributes.position, off = out.p.length / 3;
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), l = Math.hypot(x, y, z); out.p.push(cx + x, cy + y, cz + z); out.n.push(x / l, y / l, z / l); paint(cy + y, shade); }
  for (const k of core.index.array) out.i.push(k + off);
  const n = new T.Vector3(), a = new T.Vector3(), b = new T.Vector3();
  for (let i = 0; i < leaves; i++) {
    const h = 1 - 2 * (i + .5) / leaves, q = Math.sqrt(1 - h * h), g = i * 2.39996 + seed; n.set(Math.cos(g) * q, h, Math.sin(g) * q);
    a.set(rnd(i + seed) - .5, rnd(i + seed + 40) - .75, rnd(i + seed + 80) - .5).addScaledVector(n, .35).normalize(); // which way the leaf points
    b.crossVectors(n, a).normalize(); const L = size * (.75 + rnd(i + seed + 9) * .6), R = r * (.86 + rnd(i + seed + 5) * .16), o = out.p.length / 3, k = (rnd(i + seed + 3) - .3) * vary;
    const x = cx + n.x * R, y = cy + n.y * R, z = cz + n.z * R;
    for (const [u, v, up] of [[-.5, 0, .02], [.05, .34, .3], [.62, 0, .16], [.05, -.34, .3]]) { out.p.push(x + a.x * L * u + b.x * L * v + n.x * L * up, y + a.y * L * u + b.y * L * v + n.y * L * up, z + a.z * L * u + b.z * L * v + n.z * L * up); out.n.push(n.x, n.y, n.z); paint(y + a.y * L * u, k + u * .12); }
    out.i.push(o, o + 1, o + 2, o, o + 2, o + 3);
  }
}

const cache = {};
export function leafBall(pal) {
  return cache['b' + pal] ||= (() => { const m = new Mesher(); clump(m, 0, 0, 0, 1, 70, .58, pal, -1, 1, 3); return m.build(); })();
}
// The round top of a small tree in a pot, about 1 in radius. You can stand right next to it, so it's a few soft clumps with many small leaves.
export function crown(pal) {
  return cache['c' + pal] ||= (() => {
    const m = new Mesher(), deep = { core: .78, shade: -.5, vary: .62 }; clump(m, 0, 0, 0, .72, 0, 1, pal, -1, 1.05, 3, [10, 7], deep);
    for (let i = 0; i < 11; i++) { const h = i < 1 ? .9 : i < 5 ? .42 : i < 9 ? -.1 : -.5, q = Math.sqrt(1 - h * h) * .55, a = i * 2.39996 + 1; clump(m, Math.cos(a) * q, h * .62, Math.sin(a) * q, .43 + rnd(i + 4) * .07, 56, .35, pal, -1, 1.05, i * 17 + 9, [7, 5], deep); }
    return m.build();
  })();
}

// detail 1 is for trees you can walk up to, lower for the ones behind the fence.
export function treeGeo(pal, detail) {
  return cache[pal + detail] ||= (() => {
    const m = new Mesher(), bark = ['#6f4529', '#8d5c38'], sides = detail === 1 ? 9 : 5;
    const limb = (a, b, r0, r1, k) => { const d = b.clone().sub(a), l = d.length(); m.add(new T.CylinderGeometry(r1, r0, l * 1.04, sides, 1, true), new T.Matrix4().compose(a.clone().add(b).multiplyScalar(.5), new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()), new T.Vector3(1, 1, 1)), bark[k]); };
    const V = (x, y, z) => new T.Vector3(x, y, z), p = [V(0, -.05, 0), V(.03, .28, .02), V(-.04, 1.1, .04), V(.06, 1.9, 0), V(.02, 2.7, 0)];
    limb(p[0], p[1], .4, .24, 0); limb(p[1], p[2], .24, .2, 0); limb(p[2], p[3], .2, .17, 1); limb(p[3], p[4], .17, .1, 1);
    limb(V(0, 1.55, 0), V(.85, 2.45, .3), .11, .06, 1); limb(V(0, 1.7, 0), V(-.8, 2.5, -.35), .11, .06, 1); limb(V(.03, 1.8, 0), V(-.1, 2.5, .85), .09, .05, 1);
    const blobs = [[0, 3.35, 0, 1.15], [1.05, 2.8, .35, .82], [-1, 2.85, -.4, .85], [-.15, 2.7, 1, .78], [.25, 2.75, -1.02, .8], [.6, 3.75, -.35, .72], [-.55, 3.8, .35, .74], [.05, 4.35, .05, .66], [.8, 3.3, .85, .6], [-.95, 3.35, .6, .58]];
    const use = detail === 1 ? blobs : blobs.slice(0, 8);
    use.forEach(([x, y, z, r], i) => clump(m, x, y, z, r, Math.round(95 * r * r * detail) + 8, detail === 1 ? .43 : .74, pal, 1.9, 4.9, i * 31, detail === 1 ? [8, 6] : [6, 4]));
    return m.build();
  })();
}
