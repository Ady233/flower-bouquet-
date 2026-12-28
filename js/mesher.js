// Collects many small shapes into one mesh with vertex colours, so a whole building is a single draw call.
import * as T from '../vendor/three.js';

const cache = new Map();
export const col = c => { if (!cache.has(c)) cache.set(c, new T.Color(c)); return cache.get(c); };
const v = new T.Vector3(), m3 = new T.Matrix4(), UP = new T.Matrix4();
const unitBox = new T.BoxGeometry(1, 1, 1).toNonIndexed();

export class Mesher {
  constructor() { this.p = []; this.n = []; this.c = []; }

  add(geo, m = UP, color) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    const P = g.attributes.position, N = g.attributes.normal, C = g.attributes.color;
    const nm = m3.copy(m).invert().transpose();
    const c = color ? col(color) : null;
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i).applyMatrix4(m); this.p.push(v.x, v.y, v.z);
      v.fromBufferAttribute(N, i).transformDirection(nm); this.n.push(v.x, v.y, v.z);
      if (c) this.c.push(c.r, c.g, c.b); else this.c.push(C.getX(i), C.getY(i), C.getZ(i));
    }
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
    const g = new T.BufferGeometry(), f = a => new T.BufferAttribute(new Float32Array(a), 3);
    g.setAttribute('position', f(this.p)); g.setAttribute('normal', f(this.n)); g.setAttribute('color', f(this.c));
    g.computeBoundingSphere();
    return g;
  }
}
