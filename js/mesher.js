// Collects many small shapes into one mesh with vertex colours, so a whole building is a single draw call.
import * as T from '../vendor/three.js';

const cache = new Map();
export const col = c => { if (!cache.has(c)) cache.set(c, new T.Color(c)); return cache.get(c); };
const v = new T.Vector3(), nm = new T.Matrix4(), ID = new T.Matrix4();
const unitBox = new T.BoxGeometry(1, 1, 1);

export class Mesher {
  constructor() { this.p = []; this.n = []; this.c = []; this.i = []; }

  // color replaces the shape's own colours; shade makes this copy a little lighter or darker.
  add(geo, m = ID, color, shade = 1) {
    const P = geo.attributes.position, N = geo.attributes.normal, C = geo.attributes.color, off = this.p.length / 3;
    nm.copy(m).invert().transpose();
    const c = color ? col(color) : null;
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i).applyMatrix4(m); this.p.push(v.x, v.y, v.z);
      v.fromBufferAttribute(N, i).transformDirection(nm); this.n.push(v.x, v.y, v.z);
      if (c) this.c.push(c.r * shade, c.g * shade, c.b * shade); else this.c.push(C.getX(i) * shade, C.getY(i) * shade, C.getZ(i) * shade);
    }
    if (geo.index) for (const k of geo.index.array) this.i.push(k + off); else for (let i = 0; i < P.count; i++) this.i.push(i + off);
    return this;
  }

  // x and z are the middle, y is the bottom.
  box(x, y, z, w, h, d, color, ry = 0) {
    const m = new T.Matrix4().makeRotationY(ry);
    m.scale(new T.Vector3(w, h, d)).setPosition(x, y + h / 2, z);
    return this.add(unitBox, m, color);
  }

  at(geo, x, y, z, color, ry = 0, s = 1) {
    const m = new T.Matrix4().makeRotationY(ry).scale(typeof s === 'number' ? new T.Vector3(s, s, s) : s).setPosition(x, y, z);
    return this.add(geo, m, color);
  }

  build() {
    const g = new T.BufferGeometry(), f = a => new T.BufferAttribute(new Float32Array(a), 3), n = this.p.length / 3;
    g.setAttribute('position', f(this.p)); g.setAttribute('normal', f(this.n)); g.setAttribute('color', f(this.c));
    g.setIndex(new T.BufferAttribute(n > 65535 ? new Uint32Array(this.i) : new Uint16Array(this.i), 1));
    g.computeBoundingSphere();
    return g;
  }
}

// Fast version of the above for ready-made shapes: parts = [{ geo, m }]
export function merge(parts) {
  let nv = 0, ni = 0; for (const { geo } of parts) { const c = geo.userData.cut; nv += c ? c.v : geo.attributes.position.count; ni += c ? c.i : geo.index.count; }
  const p = new Float32Array(nv * 3), n = new Float32Array(nv * 3), c = new Float32Array(nv * 3), idx = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
  let o = 0, k = 0;
  for (const { geo, m } of parts) {
    const cut = geo.userData.cut, nI = cut ? cut.i : geo.index.count, nP = cut ? cut.v * 3 : geo.attributes.position.count * 3;
    const e = m.elements, P = geo.attributes.position.array, N = geo.attributes.normal.array, I = geo.index.array;
    c.set(geo.attributes.color.array.subarray(0, nP), o);
    for (let i = 0; i < nI; i++) idx[k++] = I[i] + o / 3;
    for (let i = 0; i < nP; i += 3, o += 3) {
      const x = P[i], y = P[i + 1], z = P[i + 2], a = N[i], b = N[i + 1], d = N[i + 2];
      p[o] = e[0] * x + e[4] * y + e[8] * z + e[12]; p[o + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; p[o + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
      n[o] = e[0] * a + e[4] * b + e[8] * d; n[o + 1] = e[1] * a + e[5] * b + e[9] * d; n[o + 2] = e[2] * a + e[6] * b + e[10] * d;
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('normal', new T.BufferAttribute(n, 3)); g.setAttribute('color', new T.BufferAttribute(c, 3));
  g.setIndex(new T.BufferAttribute(idx, 1)); g.computeBoundingSphere();
  return g;
}
