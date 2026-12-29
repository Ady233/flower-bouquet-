// Ady, the ragdoll cat. Smooth shapes with the markings painted on, so she needs no pictures. She faces +z.
import * as T from '../vendor/three.js';
import { Mesher } from './mesher.js';

const C = Object.fromEntries(Object.entries({ cream: '#f7ecdd', white: '#fffdfa', tan: '#e3cbb0', mask: '#8d6a57', dark: '#5d4338', pink: '#f0a3a8', nose: '#ee8791' }).map(([k, v]) => [k, new T.Color(v)]));
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const bump = (d, x, y, z, w) => Math.exp(-((d.x - x) ** 2 + (d.y - y) ** 2 + (d.z - z) ** 2) / (w * w));

function build(P, K, I, row) { // row = points in one ring. Its first and last point sit in the same place, so they share a normal and no seam shows.
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('color', new T.BufferAttribute(new Float32Array(K), 3)); g.setIndex(I); g.computeVertexNormals();
  const N = g.attributes.normal, a = new T.Vector3(), b = new T.Vector3(); for (let i = 0; i < N.count; i += row) { a.fromBufferAttribute(N, i).add(b.fromBufferAttribute(N, i + row - 1)).normalize(); N.setXYZ(i, a.x, a.y, a.z); N.setXYZ(i + row - 1, a.x, a.y, a.z); }
  return g;
}
// A ball pushed in and out by shape(d), where d is the direction from the middle. paint(d, colour) picks the colour.
function blob(shape, paint, nu = 36, nv = 26) {
  const P = [], K = [], I = [], d = new T.Vector3(), c = new T.Color();
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const v = j / nv * Math.PI, u = i / nu * Math.PI * 2; d.set(Math.sin(v) * Math.sin(u), Math.cos(v), Math.sin(v) * Math.cos(u));
    paint(d, c); K.push(c.r, c.g, c.b); P.push(...shape(d));
    if (i && j) { const o = j * (nu + 1) + i, w = nu + 1; I.push(o - w - 1, o - 1, o - w, o - w, o - 1, o); }
  }
  return build(P, K, I, nu + 1);
}
// A tube through points [y, z, half width, half height], for the body, legs and tail. paint(t, up, colour, side) picks the colour.
function tube(pts, paint, fluff = 0, nu = 18, per = 5) {
  const P = [], K = [], I = [], c = new T.Color(), n = (pts.length - 1) * per;
  const at = t => { const f = Math.min(pts.length - 1.0001, Math.max(0, t) * (pts.length - 1)), i = Math.floor(f), u = f - i, q = k => pts[Math.max(0, Math.min(pts.length - 1, k))]; return [0, 1, 2, 3].map(k => { const [a, b, d, e] = [q(i - 1)[k], q(i)[k], q(i + 1)[k], q(i + 2)[k]]; return .5 * (2 * b + (d - a) * u + (2 * a - 5 * b + 4 * d - e) * u * u + (3 * b - a - 3 * d + e) * u ** 3); }); };
  for (let j = 0; j <= n; j++) {
    const t = j / n, [y, z, rx, ry] = at(t), a = at(t - .01), b = at(t + .01), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ny = (b[1] - a[1]) / l, nz = -(b[0] - a[0]) / l; // across the tube, pointing up
    for (let i = 0; i <= nu; i++) {
      const u = i / nu * Math.PI * 2, s = Math.sin(u), k = Math.cos(u), f = 1 + fluff * Math.sin(u * 7 + j * 1.9) * Math.sin(t * Math.PI), w = Math.max(.001, ry) * k * f;
      P.push(Math.max(.001, rx) * s * f, y + ny * w, z + nz * w); paint(t, k, c, Math.abs(s)); K.push(c.r, c.g, c.b);
      if (i && j) { const o = j * (nu + 1) + i, q = nu + 1; I.push(o - q - 1, o - 1, o - q, o - q, o - 1, o); }
    }
  }
  return build(P, K, I, nu + 1);
}

export function catModel(mat) {
  const put = (geo, x, y, z, to) => { const o = new T.Mesh(geo, mat); o.position.set(x, y, z); o.frustumCulled = false; to?.add(o); return o; };
  const lock = new T.ConeGeometry(1, 1, 8).translate(0, -.5, 0).rotateX(Math.PI), orb = new T.SphereGeometry(1, 12, 8), dot = new T.SphereGeometry(1, 6, 4); // a lock of fur, pointing down
  const fur = (m, x, y, z, rx, rz, w, l, c) => m.add(lock, new T.Matrix4().makeTranslation(x, y, z).multiply(new T.Matrix4().makeRotationZ(rz)).multiply(new T.Matrix4().makeRotationX(rx)).multiply(new T.Matrix4().makeScale(w, l, w * .55)), c);

  // body: rump, waist, chest, neck
  const M = new Mesher();
  M.add(tube([[.3, -.3, .01, .01], [.305, -.285, .075, .078], [.305, -.22, .112, .122], [.296, -.11, .104, .112], [.292, .01, .097, .106], [.3, .11, .1, .118], [.33, .185, .094, .112], [.385, .225, .078, .088], [.44, .25, .05, .05]],
    (t, up, c, side) => { c.copy(C.cream).lerp(C.tan, smooth(.2, .95, up) * (1 - smooth(.62, .8, t)) * .85).lerp(C.white, Math.max(smooth(.1, .7, -up), smooth(.68, .84, t) * (1 - smooth(.3, .9, up)))); }, .022, 26));
  // chest ruff
  M.add(blob(d => { const zig = 1 + .16 * smooth(-.1, -.8, d.y) * Math.cos(Math.atan2(d.x, d.z) * 7); return [d.x * .098, .315 + d.y * .118 * zig, .185 + d.z * .088 * (1 + .1 * smooth(0, -.7, d.y))]; }, (d, c) => c.copy(C.white).lerp(C.cream, smooth(.2, -.6, d.z)), 42, 14));
  M.at(new T.TorusGeometry(.0905, .0115, 7, 24).rotateX(Math.PI / 2 + .62), 0, .392, .226, '#ff4f8f'); M.at(orb, 0, .33, .312, '#ffcf3d', 0, new T.Vector3(.0165, .0175, .01));
  const body = put(M.build(), 0, 0, 0);

  // legs: the front ones are straight, the back ones have a big thigh and a bent hock
  const socks = (t, up, c) => c.copy(C.cream).lerp(C.mask, smooth(.22, .45, t)).lerp(C.dark, smooth(.45, .66, t) * .6).lerp(C.white, smooth(.74, .8, t));
  const paw = (z, w) => { const m = new Mesher(); m.add(blob(d => [d.x * w, -.232 + d.y * .021 * (d.y < 0 ? .7 : 1.15), z + d.z * w * 1.32], (d, c) => c.copy(C.white), 18, 12)); for (const s of [-1, 1]) m.at(new T.SphereGeometry(1, 8, 6), s * w * .36, -.232, z + w * 1.08, '#fffdfa', 0, new T.Vector3(w * .34, .0145, w * .34)); for (const s of [-.37, 0, .37]) m.box(s * w, -.236, z + w * 1.33, .0022, .013, .004, '#d9c4b6'); return m; };
  const leg = (pts, z, w) => { const m = paw(z, w); m.add(tube(pts, socks, 0, 14)); return m.build(); };
  const front = leg([[.06, -.015, .02, .02], [.03, -.01, .046, .056], [-.03, -.004, .041, .046], [-.1, .004, .033, .034], [-.17, 0, .029, .029], [-.215, .008, .031, .031], [-.245, .012, .02, .02]], .018, .036);
  const back = leg([[.07, .0, .02, .03], [.045, .005, .05, .078], [-.01, .02, .052, .082], [-.075, .018, .038, .052], [-.13, -.022, .027, .031], [-.18, -.034, .025, .027], [-.22, -.02, .029, .029], [-.246, -.012, .02, .02]], .008, .038);
  const legs = [[-.058, .165, front], [.058, .165, front], [-.068, -.205, back], [.068, -.205, back]].map(([x, z, g]) => put(g, x, .25, z, body));

  // a long plume of a tail
  const tail = put(tube([[-.01, .03, .02, .02], [0, -.02, .028, .028], [.03, -.085, .042, .042], [.1, -.14, .058, .058], [.2, -.165, .066, .066], [.3, -.15, .064, .064], [.385, -.105, .052, .052], [.44, -.045, .03, .03], [.455, -.005, .004, .004]], (t, up, c) => c.copy(C.mask).lerp(C.dark, smooth(.25, .8, t)), .1, 18), 0, .345, -.265, body);

  // head
  const R = [.112, .097, .1], shape = d => {
    const cheek = bump(d, .82, -.42, .3, .45) + bump(d, -.82, -.42, .3, .45), pads = bump(d, .2, -.36, .9, .3) + bump(d, -.2, -.36, .9, .3), chin = bump(d, 0, -.68, .72, .3), eye = bump(d, .47, .1, .87, .26) + bump(d, -.47, .1, .87, .26), nose = bump(d, 0, -.02, 1, .3);
    const k = 1 + cheek * .13 - eye * .075; return [d.x * R[0] * k, d.y * R[1] * k * (d.y > .55 ? 1 - (d.y - .55) * .22 : 1), d.z * R[2] * k + pads * .031 + chin * .017 + nose * .021];
  };
  const H = new Mesher();
  H.add(blob(shape, (d, c) => {
    const ax = Math.abs(d.x), blaze = .055 + smooth(.62, -.42, d.y) * .5; // the white upside-down V
    const m = smooth(-.35, .25, d.z) * smooth(-.42, -.02, d.y + (1 - ax) * -.1) * (1 - smooth(.93, 1, ax)), near = Math.min(1, bump(d, .5, .16, .84, .42) + bump(d, -.5, .16, .84, .42) + bump(d, .6, .72, .15, .4) + bump(d, -.6, .72, .15, .4));
    c.copy(C.cream).lerp(C.tan, smooth(0, .6, d.y) * .7).lerp(C.mask, Math.min(1, m * (.35 + near * .75))).lerp(C.dark, m * smooth(.75, 1, near) * .35).lerp(C.white, d.z > -.1 ? 1 - smooth(blaze, blaze + .1, ax) : 0).lerp(C.white, smooth(-.35, -.55, d.y));
  }, 52, 38));
  const dir = new T.Vector3(), onFace = (x, y, out = 0) => { dir.set(x / .112, y / .097, 1); dir.z = Math.sqrt(Math.max(.05, 1 - dir.x ** 2 - dir.y ** 2)); return shape(dir.normalize())[2] + out; }; // how far forward the face is at (x, y)
  for (const s of [-1, 1]) {
    // ears: a wide shell with a pink inside and a wisp of fur
    const ear = (r, h, z, c, c2) => { const g = tube([[-.03, 0, r, r * .5], [0, 0, r, r * .5], [h * .4, 0, r * .72, r * .34], [h * .75, 0, r * .34, r * .18], [h, 0, .006, .006]], (t, up, k) => k.copy(c).lerp(c2, t), 0, 14, 4); return [g, z]; };
    const place = (z, y = 0) => new T.Matrix4().makeTranslation(.07 * s, .07 + y, -.012 + z).multiply(new T.Matrix4().makeRotationZ(-s * .3)).multiply(new T.Matrix4().makeRotationY(s * .35)).multiply(new T.Matrix4().makeRotationX(-.08));
    H.add(ear(.052, .108, 0, C.mask, C.dark)[0], place(0)); H.add(ear(.036, .08, 0, C.pink, C.pink)[0], place(.0165, .004));
    fur(H, .052 * s, .098, .026, -2.75, -s * .15, .012, .045, '#fff6ec'); fur(H, .066 * s, .095, .026, -2.8, -s * .4, .011, .04, '#fff6ec');
    // cheek fur sweeping back
    for (const [y, z, l, r] of [[-.02, .005, .06, 1.15], [-.045, .012, .07, .85], [-.066, .022, .062, .5]]) fur(H, .1 * s, y, z, 0, s * r, .022, l, '#f9efe2');
    for (const [y, a] of [[-.028, .2], [-.036, 0], [-.044, -.2]]) { H.add(new T.CylinderGeometry(.0004, .0012, .13, 4).rotateZ(-Math.PI / 2 * s).translate(.065 * s, 0, 0), new T.Matrix4().makeTranslation(.03 * s, y, onFace(.03, y, -.003)).multiply(new T.Matrix4().makeRotationZ(s * a)).multiply(new T.Matrix4().makeRotationY(s * .35)), '#ffffff'); }
    for (const [x, y] of [[.018, -.03], [.026, -.037], [.02, -.043]]) H.at(dot, x * s, y, onFace(x, y), '#c9ada0', 0, .0017);
  }
  // nose and a little smile
  H.add(blob(d => [d.x * .0135 * (1 + d.y * .45), -.0125 + d.y * .0085, onFace(0, -.0125) + d.z * .0075], (d, c) => c.copy(C.nose), 14, 10));
  const line = (x, y, w, a) => H.add(new T.CylinderGeometry(.0015, .0015, w, 5).rotateZ(Math.PI / 2), new T.Matrix4().makeRotationZ(a).setPosition(x, y, onFace(x, y, .0006)), '#6b4a3e');
  line(0, -.0265, .013, Math.PI / 2); for (const s of [-1, 1]) { line(.0055 * s, -.0365, .0125, -s * .45); line(.0165 * s, -.0372, .0125, s * .36); }
  const head = put(H.build(), 0, .475, .285, body); head.scale.setScalar(1.12);

  // eyes: almond shaped, turned up at the outside
  const E = new Mesher(), L = new Mesher(), v = (x, y, z) => new T.Vector3(x, y, z);
  const eyeAt = (s, dx, dy, dz) => new T.Matrix4().makeTranslation(.0475 * s, .0105, .0805).multiply(new T.Matrix4().makeRotationY(s * .42)).multiply(new T.Matrix4().makeRotationX(-.06)).multiply(new T.Matrix4().makeRotationZ(s * .3)).multiply(new T.Matrix4().makeTranslation(dx * s, dy, dz));
  const almond = (w, h, dep, c, c2) => blob(d => [d.x * w, d.y * h * (1 - .34 * Math.abs(d.x) ** 1.5), d.z * dep], (d, k) => k.set(c).lerp(new T.Color(c2 || c), smooth(-.7, .7, d.y)), 18, 10);
  for (const s of [-1, 1]) {
    E.add(almond(.0305, .0235, .0095, '#3a2822'), eyeAt(s, 0, 0, .001)); E.add(almond(.0268, .0202, .0108, '#7fd0ff', '#2f8fee'), eyeAt(s, 0, -.0004, .0022));
    E.add(orb, eyeAt(s, -.001, 0, .0118).multiply(new T.Matrix4().makeScale(.0062, .0165, .0028)), '#10182e'); E.add(orb, eyeAt(s, 0, .0078, .0142).multiply(new T.Matrix4().makeScale(.0048, .0048, .002)), '#ffffff'); E.add(orb, eyeAt(s, .008, -.008, .0125).multiply(new T.Matrix4().makeScale(.0025, .0025, .0015)), '#d8f0ff');
    for (let i = 0; i < 7; i++) { const t = i / 6 * 2 - 1; L.add(dot, eyeAt(s, t * .024, -.004 - (1 - t * t) * .007, .0065).multiply(new T.Matrix4().makeScale(.0052, .0021, .003)), '#3a2822'); }
  }
  return { body, legs, tail, head, eyes: put(E.build(), 0, 0, 0, head), lids: put(L.build(), 0, 0, 0, head) };
}
